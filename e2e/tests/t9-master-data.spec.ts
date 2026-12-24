import { expect, test, type Page } from '@playwright/test'
import { apiAs, createFreeFlightPeriod, resetDemoData } from '../support/api'
import { noHorizontalScroll, serious } from '../support/a11y'
import { freshPage, loginViaUi, signIn } from '../support/auth'
import { e2eEnv } from '../support/env'

// T9 (PRD frontend 13 dan 19): ADMIN menambah kru dan kredensialnya; scheduler menyusun pairing
// dari dua penerbangan bebas, dan pairing yang tidak kembali ke base ditolak dengan alasannya.
// axe dijalankan di halaman data master. Periode 2027-08 tidak dipakai skenario lain.
const MONTH = '2027-08'
let periodId = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  periodId = (await createFreeFlightPeriod(api, MONTH, MONTH)).period.id
  await api.dispose()
})

async function signInAdmin(page: Page): Promise<void> {
  await loginViaUi(page, e2eEnv.adminUser(), e2eEnv.adminPassword())
  await expect(page).not.toHaveURL(/\/login/)
}

async function choose(
  page: Page,
  scope: ReturnType<Page['getByRole']>,
  label: string,
  option: RegExp,
) {
  await scope.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option }).click()
  // axe menilai overlay yang masih tertutup animasi; tunggu sampai lepas dari DOM.
  await expect(page.locator('.p-select-overlay')).toHaveCount(0)
}

test('the admin adds a crew member and a credential', async ({ browser }) => {
  const page = await freshPage(browser)
  await signInAdmin(page)
  await page.goto('/crew')
  await expect(page.getByRole('heading', { level: 1, name: 'Kru' })).toBeVisible()
  expect(await serious(page)).toEqual([])
  await page.getByRole('button', { name: 'Tambah kru' }).click()

  const dialog = page.getByRole('dialog', { name: 'Tambah kru' })
  await dialog.getByLabel('Nomor pegawai').fill('AD-9001')
  await dialog.getByLabel('Nama lengkap').fill('Kru Uji Fiktif')
  await dialog.getByLabel('Mulai bekerja').fill('2026-11-02')
  await choose(page, dialog, 'Kelompok', /^Kabin$/)
  await choose(page, dialog, 'Posisi', /^Purser$/)
  await choose(page, dialog, 'Base', /^CGK/)
  await dialog.getByRole('button', { name: 'Simpan' }).click()
  await expect(dialog).toBeHidden()

  await expect(page.getByRole('heading', { level: 1, name: /Kru Uji Fiktif/ })).toBeVisible()
  await page.getByRole('tab', { name: 'Kredensial' }).click()
  await page.getByRole('button', { name: 'Tambah kredensial' }).click()
  const credential = page.getByRole('dialog', { name: 'Tambah kredensial' })
  await choose(page, credential, 'Jenis', /^Medis$/)
  await credential.getByLabel('Berlaku dari').fill('2026-11-02')
  await credential.getByLabel('Berlaku sampai').fill('2030-11-01')
  await credential.getByRole('button', { name: 'Tambah', exact: true }).click()
  await expect(credential).toBeHidden()

  const table = page.getByRole('table', { name: 'Kredensial kru' })
  await expect(table.getByRole('row').filter({ hasText: 'Medis' })).toContainText('hari lagi')
  expect(await serious(page)).toEqual([])
  await noHorizontalScroll(page)
  await page.close()
})

test('the scheduler builds a pairing from two free flights', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await page.goto(`/periods/${periodId}/roster`)
  await page.getByRole('button', { name: 'Buat pairing' }).click()

  const dialog = page.getByRole('dialog', { name: 'Buat pairing' })
  await dialog.getByLabel('Kode pairing').fill('P2708-001')
  await choose(page, dialog, 'Tipe pesawat', /^A320/)
  await choose(page, dialog, 'Base', /^CGK/)
  await dialog.getByRole('button', { name: 'Tambahkan AD951 CGK → SUB' }).click()
  await dialog.getByRole('button', { name: 'Tambahkan AD952 SUB → CGK' }).click()
  await expect(dialog.getByTestId('builder-leg')).toHaveCount(2)
  expect(await serious(page)).toEqual([])
  await dialog.getByRole('button', { name: 'Buat pairing' }).click()
  await expect(dialog).toBeHidden()

  await expect(page.getByText('Pairing P2708-001 dibuat.')).toBeVisible()
  const panel = page.getByTestId('pairing-panel')
  await expect(panel.getByRole('heading', { name: 'P2708-001' })).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Ubah leg' })).toBeVisible()
})

test('a pairing that does not return to base is refused with its reason', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await page.goto(`/periods/${periodId}/roster`)
  await page.getByRole('button', { name: 'Buat pairing' }).click()

  const dialog = page.getByRole('dialog', { name: 'Buat pairing' })
  await dialog.getByLabel('Kode pairing').fill('P2708-002')
  await choose(page, dialog, 'Tipe pesawat', /^A320/)
  await choose(page, dialog, 'Base', /^CGK/)
  await dialog.getByRole('button', { name: 'Tambahkan AD953 CGK → SUB' }).click()
  await dialog.getByRole('button', { name: 'Buat pairing' }).click()

  await expect(dialog.getByTestId('rule-problems')).toBeVisible()
  await expect(dialog).toBeVisible()
  expect(await serious(page)).toEqual([])
})

test('master data pages pass axe for the scheduler and the admin', async ({ browser }) => {
  const scheduler = await freshPage(browser)
  await signIn(scheduler, 'scheduler1')
  for (const path of [`/flights?period=${periodId}`, '/reference', '/crew']) {
    await scheduler.goto(path)
    await expect(scheduler.locator('main h1')).toBeVisible()
    await expect(scheduler.getByRole('table').first()).toBeVisible()
    expect(await serious(scheduler), path).toEqual([])
  }
  await scheduler.getByRole('table', { name: 'Daftar kru' }).getByRole('link').first().click()
  await expect(scheduler.getByRole('tablist')).toBeVisible()
  expect(await serious(scheduler), '/crew/:id').toEqual([])
  await scheduler.close()

  const admin = await freshPage(browser)
  await signInAdmin(admin)
  await admin.goto('/users')
  await expect(admin.getByRole('table', { name: 'Daftar pengguna' })).toBeVisible()
  expect(await serious(admin), '/users').toEqual([])
  await admin.close()
})
