import { expect, test } from '@playwright/test'
import { apiAs, notificationsOf, resetDemoData } from '../support/api'
import { noHorizontalScroll, serious } from '../support/a11y'
import { freshPage, signIn } from '../support/auth'

// T6 bagian FM3 (PRD frontend 15 dan 19): kru mengajukan cuti lalu membatalkannya; scheduler
// menolak pengajuan dengan alasan dan kru melihat alasannya. Rentang cuti di bulan tanpa tugas.
test.beforeAll(async () => {
  await resetDemoData()
})

test('the crew member requests leave and cancels it', async ({ page }) => {
  await signIn(page, 'ad-1001')
  await page.goto('/me/leave')
  await expect(page.getByRole('heading', { level: 1, name: 'Cuti saya' })).toBeVisible()
  await page.getByRole('button', { name: 'Ajukan cuti' }).click()

  const dialog = page.getByRole('dialog', { name: 'Ajukan cuti' })
  await dialog.getByLabel('Tanggal mulai').fill('2027-06-14')
  await dialog.getByLabel('Tanggal selesai').fill('2027-06-16')
  await dialog.getByLabel('Catatan').fill('Acara keluarga')
  await dialog.getByRole('button', { name: 'Kirim pengajuan' }).click()
  await expect(dialog).toBeHidden()

  const table = page.getByRole('table', { name: 'Pengajuan cuti saya' })
  const row = table.getByRole('row').filter({ hasText: '14 Jun 2027' })
  await expect(row).toContainText('Menunggu')
  await expect(row).toContainText('Cuti tahunan')
  expect(await serious(page)).toEqual([])

  await row.getByRole('button', { name: 'Batalkan' }).click()
  await page
    .getByRole('dialog', { name: 'Batalkan pengajuan cuti?' })
    .getByRole('button', { name: 'Batalkan pengajuan' })
    .click()
  await expect(row).toContainText('Dibatalkan')
  await expect(row.getByRole('button', { name: 'Batalkan' })).toHaveCount(0)
})

test('the scheduler rejects with a reason and the crew member sees it', async ({ browser }) => {
  const crew = await apiAs('ad-1002')
  await crew.post('/api/v1/leave-requests', {
    type: 'TRAINING',
    startDate: '2027-07-05',
    endDate: '2027-07-07',
    reason: 'Kursus penyegaran',
  })
  await crew.dispose()

  const scheduler = await freshPage(browser)
  await signIn(scheduler, 'scheduler1')
  await scheduler.goto('/leave')
  const table = scheduler.getByRole('table', { name: 'Antrean pengajuan cuti' })
  const row = table.getByRole('row').filter({ hasText: 'AD-1002' })
  await expect(row).toContainText('Pelatihan')
  expect(await serious(scheduler)).toEqual([])
  await row.getByRole('button', { name: /AD-1002/ }).click()

  const detail = scheduler.getByTestId('leave-detail')
  await expect(detail).toContainText('Kursus penyegaran')
  await expect(detail).toContainText('Tidak ada penugasan yang bertabrakan.')
  expect(await serious(scheduler)).toEqual([])
  await detail.getByRole('button', { name: 'Tolak' }).click()
  const reject = scheduler.getByRole('dialog', { name: 'Tolak pengajuan cuti' })
  await reject
    .getByLabel('Alasan penolakan')
    .fill('Jadwal pelatihan bentrok dengan ujian simulator')
  await reject.getByRole('button', { name: 'Tolak' }).click()
  await expect(detail).toContainText('Ditolak')
  await expect(detail.getByRole('button', { name: 'Tolak' })).toHaveCount(0)
  await scheduler.close()

  const page = await freshPage(browser)
  await signIn(page, 'ad-1002')
  await page.goto('/me/leave')
  const own = page.getByRole('row').filter({ hasText: '5 Jul 2027' })
  await expect(own).toContainText('Ditolak')
  await expect(own).toContainText('Jadwal pelatihan bentrok dengan ujian simulator')
  await page.close()

  const notes = await notificationsOf('ad-1002')
  expect(notes.map((n) => n.type)).toContain('LEAVE_DECIDED')
})

test.describe('phone', () => {
  test.use({ viewport: { width: 375, height: 740 } })

  test('/me/leave and /me/swaps fit a 375 px screen', async ({ page }) => {
    await signIn(page, 'ad-1003')
    await page.goto('/me/leave')
    await expect(page.getByRole('button', { name: 'Ajukan cuti' })).toBeVisible()
    await noHorizontalScroll(page)
    expect(await serious(page)).toEqual([])

    await page.goto('/me/swaps')
    await expect(page.getByRole('tab', { name: /Masuk/ })).toBeVisible()
    await noHorizontalScroll(page)
    expect(await serious(page)).toEqual([])
  })
})
