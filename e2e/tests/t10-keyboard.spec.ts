import type { Locator, Page } from '@playwright/test'
import { apiAs, createSmallPeriod, resetDemoData } from '../support/api'
import { e2eEnv } from '../support/env'
import { assignDialog, pairingPanel } from '../support/roster'
import { expect, test } from '../support/fixtures'

// PRD frontend 22 (Kualitas): alur scheduler hanya dengan keyboard. Fokus dipindah dengan Tab dan
// panah, aksi dengan Enter dan Spasi; tidak ada klik tetikus. Login, buka periode lewat menu,
// buka pairing dari Daftar pairing, isi enam kursi lewat dialog kandidat, terbitkan, lalu keluar.
const periodName = '2027-03'

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  await createSmallPeriod(api, periodName, periodName)
  await api.dispose()
})

async function isFocused(target: Locator): Promise<boolean> {
  return target.evaluate(
    (el) => el === document.activeElement || el.contains(document.activeElement),
  )
}

/** Menekan Tab (atau Shift+Tab) sampai target menerima fokus; gagal bila tidak terjangkau. */
async function tabTo(page: Page, target: Locator, { back = false, max = 80 } = {}): Promise<void> {
  await expect(target).toBeVisible()
  for (let i = 0; i < max; i++) {
    if (await isFocused(target)) return
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab')
  }
  throw new Error(`Tidak terjangkau dengan ${back ? 'Shift+Tab' : 'Tab'}: ${target.toString()}`)
}

/**
 * Di dalam tabel berfokus baris: Tab ke baris pertama, lalu panah bawah sampai baris target berfokus.
 * Bila tabel dirender ulang (data kandidat slot baru tiba) dan fokus keluar, masuk lagi dengan Tab.
 */
async function arrowTo(page: Page, table: Locator, target: Locator, max = 40): Promise<void> {
  const first = table.locator('tbody').getByRole('row').first()
  for (let i = 0; i < max; i++) {
    if (await isFocused(target)) return
    if (await isFocused(table)) await page.keyboard.press('ArrowDown')
    else await tabTo(page, first)
  }
  throw new Error(`Baris tidak terjangkau dengan panah: ${target.toString()}`)
}

async function fillSlotWithKeyboard(page: Page, slotLabel: string): Promise<void> {
  const panel = pairingPanel(page)
  await tabTo(page, panel.getByRole('button', { name: `Tugaskan kru ke ${slotLabel}` }))
  await page.keyboard.press('Enter')
  const dialog = assignDialog(page)
  await expect(dialog).toBeVisible()
  const table = dialog.getByRole('table', { name: 'Kandidat kru' })
  const rows = table.locator('tbody').getByRole('row')
  await expect(rows.first()).toContainText(/AD-\d+/)
  await arrowTo(page, table, rows.filter({ hasNotText: 'Tidak layak' }).first())
  await page.keyboard.press('Space')
  await expect(dialog.getByText(/^Boleh ditugaskan/)).toBeVisible()
  await tabTo(page, dialog.getByRole('button', { name: 'Tugaskan', exact: true }))
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(panel.getByTestId('slot-row').filter({ hasText: slotLabel })).toContainText(/AD-\d+/)
}

test('a scheduler builds and publishes a period using only the keyboard', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/login')
  await tabTo(page, page.getByLabel('Nama pengguna'))
  await page.keyboard.type('scheduler1')
  await tabTo(page, page.getByLabel('Kata sandi', { exact: true }))
  await page.keyboard.type(e2eEnv.demoPassword())
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/roster/)

  await tabTo(page, page.getByRole('link', { name: 'Periode', exact: true }))
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/periods$/)
  await tabTo(
    page,
    page
      .getByRole('row')
      .filter({ hasText: periodName })
      .getByRole('link', { name: 'Buka roster', exact: true }),
  )
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: periodName })).toBeVisible()

  await tabTo(page, page.getByRole('button', { name: 'P2702-001', exact: true }))
  await page.keyboard.press('Enter')
  await expect(pairingPanel(page).getByRole('heading', { name: 'P2702-001' })).toBeVisible()

  for (const slot of [
    'Kapten 1',
    'Kopilot 1',
    'Purser 1',
    'Pramugari/a 1',
    'Pramugari/a 2',
    'Pramugari/a 3',
  ])
    await fillSlotWithKeyboard(page, slot)
  await expect(page.getByTestId('stat-slots')).toHaveText('6 dari 6')

  await tabTo(page, page.getByRole('button', { name: 'Terbitkan', exact: true }), { back: true })
  await page.keyboard.press('Enter')
  const confirm = page.getByRole('dialog', { name: `Terbitkan ${periodName}?` })
  await expect(confirm).toBeVisible()
  await tabTo(page, confirm.getByRole('button', { name: 'Terbitkan', exact: true }))
  await page.keyboard.press('Enter')
  await expect(page.getByText(`${periodName} diterbitkan.`)).toBeVisible()

  await tabTo(page, page.getByRole('button', { name: 'Keluar' }), { back: true })
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/login$/)
})
