import { expect, test, type Page } from '@playwright/test'
import {
  apiAs,
  createSwapPeriod,
  notificationsOf,
  resetDemoData,
  scheduledPairings,
} from '../support/api'
import { serious } from '../support/a11y'
import { freshPage, signIn } from '../support/auth'

// T7 (PRD frontend 15 dan 19): ad-1001 mengajukan tukar dari kartu duty, ad-1002 menerima,
// scheduler menyetujui; jadwal keduanya tertukar dan keduanya menerima SWAP_DECIDED. Varian:
// scheduler menolak dengan alasan dan pengaju melihat alasannya. Fixture: periode terbit 2027-05
// dengan dua pairing, kaptennya ad-1001 (tanggal 10) dan ad-1002 (tanggal 12).
const MONTH = '2027-05'
const FIRST = 'P2705-001'
const SECOND = 'P2705-002'

test.beforeEach(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  await createSwapPeriod(api, MONTH, MONTH)
  await api.dispose()
})

async function requestSwapFromDutyCard(page: Page): Promise<void> {
  await signIn(page, 'ad-1001')
  await page.goto(`/me?month=${MONTH}`)
  await page.getByRole('tab', { name: 'Agenda' }).click()
  await page.getByRole('button', { name: `Tukar pairing ${FIRST}` }).click()

  const dialog = page.getByRole('dialog', { name: 'Ajukan tukar jadwal' })
  await expect(dialog).toContainText(FIRST)
  await dialog.getByRole('button', { name: 'Lanjut' }).click()
  await dialog.getByRole('combobox', { name: 'Rekan' }).click()
  await page.getByRole('option', { name: /AD-1002/ }).click()
  // Overlay pilihan menutup dengan animasi; axe baru berjalan setelah overlay lepas dari DOM.
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(page.locator('.p-select-overlay')).toHaveCount(0)
  await dialog.getByRole('radio', { name: new RegExp(SECOND) }).check()
  expect(await serious(page)).toEqual([])
  await dialog.getByRole('button', { name: 'Lanjut' }).click()
  await dialog.getByLabel('Alasan').fill('Ada acara keluarga')
  await dialog.getByRole('button', { name: 'Kirim permintaan' }).click()
  await expect(dialog).toBeHidden()

  await page.goto('/me/swaps?tab=outgoing')
  const card = page.getByTestId('swap-card')
  await expect(card).toContainText('Kepada AD-1002')
  await expect(card).toContainText('Menunggu rekan')
  await expect(card.locator('[aria-current="step"]')).toContainText('Rekan')
}

async function acceptAsPeer(page: Page): Promise<void> {
  await signIn(page, 'ad-1002')
  await page.goto('/me/swaps')
  const card = page.getByTestId('swap-card')
  await expect(card).toContainText('Dari AD-1001')
  await expect(card).toContainText(FIRST)
  expect(await serious(page)).toEqual([])
  await card.getByRole('button', { name: 'Terima' }).click()
  await expect(card).toContainText('Menunggu scheduler')
  await expect(card.locator('[aria-current="step"]')).toContainText('Scheduler')
}

async function openInScheduler(page: Page) {
  await signIn(page, 'scheduler1')
  await page.goto('/swaps')
  const row = page
    .getByRole('table', { name: 'Antrean tukar jadwal' })
    .getByRole('row')
    .filter({ hasText: 'AD-1001' })
  await expect(row).toContainText('Menunggu scheduler')
  expect(await serious(page)).toEqual([])
  await row.getByRole('button', { name: /AD-1001/ }).click()
  const detail = page.getByTestId('swap-detail')
  await expect(detail).toContainText(FIRST)
  await expect(detail).toContainText(SECOND)
  return detail
}

test('a swap requested, accepted and approved changes both schedules', async ({ browser }) => {
  const requester = await freshPage(browser)
  await requestSwapFromDutyCard(requester)
  await requester.close()

  const peer = await freshPage(browser)
  await acceptAsPeer(peer)
  await peer.close()

  const scheduler = await freshPage(browser)
  const detail = await openInScheduler(scheduler)
  expect(await serious(scheduler)).toEqual([])
  await detail.getByRole('button', { name: 'Setujui' }).click()
  await scheduler
    .getByRole('dialog', { name: 'Setujui tukar jadwal?' })
    .getByRole('button', { name: 'Setujui' })
    .click()
  await expect(detail).toContainText('Disetujui')
  await scheduler.close()

  expect(await scheduledPairings('ad-1001', MONTH)).toEqual([SECOND])
  expect(await scheduledPairings('ad-1002', MONTH)).toEqual([FIRST])
  for (const user of ['ad-1001', 'ad-1002']) {
    expect((await notificationsOf(user)).map((n) => n.type)).toContain('SWAP_DECIDED')
  }

  const page = await freshPage(browser)
  await signIn(page, 'ad-1001')
  await page.goto(`/me?month=${MONTH}`)
  await page.getByRole('tab', { name: 'Agenda' }).click()
  await expect(page.getByTestId('duty-card')).toContainText(SECOND)
  await page.close()
})

test('a rejected swap shows the scheduler reason to the requester', async ({ browser }) => {
  const requester = await freshPage(browser)
  await requestSwapFromDutyCard(requester)
  await requester.close()

  const peer = await freshPage(browser)
  await acceptAsPeer(peer)
  await peer.close()

  const scheduler = await freshPage(browser)
  const detail = await openInScheduler(scheduler)
  await detail.getByRole('button', { name: 'Tolak' }).click()
  const reject = scheduler.getByRole('dialog', { name: 'Tolak tukar jadwal' })
  await reject.getByLabel('Alasan penolakan').fill('Kapten cadangan belum tersedia')
  await reject.getByRole('button', { name: 'Tolak' }).click()
  await expect(detail).toContainText('Ditolak')
  await scheduler.close()

  const page = await freshPage(browser)
  await signIn(page, 'ad-1001')
  await page.goto('/me/swaps?tab=outgoing')
  const card = page.getByTestId('swap-card')
  await expect(card).toContainText('Ditolak')
  await expect(card).toContainText('Kapten cadangan belum tersedia')
  await page.close()
  expect(await scheduledPairings('ad-1001', MONTH)).toEqual([FIRST])
})
