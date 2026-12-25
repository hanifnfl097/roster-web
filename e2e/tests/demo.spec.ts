import { expect, test } from '@playwright/test'
import { apiAs, pairingByCode, periodByName, resetDemoData } from '../support/api'
import { serious } from '../support/a11y'
import { freshPage, signIn } from '../support/auth'

// Skenario Demo (PRD frontend 19, ADR 0002): scheduler membuka periode seed 2027-01, menjalankan
// auto-suggest dan menerima semua usulan, sehingga slot kosong berkurang. Pairing P2701-T7-1 yang
// mustahil diisi dihapus lewat tombol Hapus pairing di panel (FM4), lalu periode diterbitkan dan
// ad-1003 melihat jadwal Januari.
const T7 = 'P2701-T7-1'

interface Summary {
  slots: { filled: number; required: number }
}

test('the scheduler fills January with the solver, publishes it, and crew see it', async ({
  browser,
}) => {
  test.setTimeout(8 * 60_000)
  await resetDemoData()
  const api = await apiAs('scheduler1')
  const period = await periodByName(api, '2027-01')
  const before = await api.get<Summary>(`/api/v1/roster-periods/${period.id}/summary`)
  const emptyBefore = before.slots.required - before.slots.filled
  expect(emptyBefore).toBeGreaterThan(0)

  const page = await freshPage(browser)
  await signIn(page, 'scheduler1')
  await page.goto(`/periods/${period.id}/roster`)
  await page.getByRole('button', { name: 'Auto-suggest' }).click()
  await expect(page).toHaveURL(new RegExp(`/periods/${period.id}/solver`))
  await expect(page.getByRole('heading', { level: 1, name: 'Auto-suggest' })).toBeVisible()
  expect(await serious(page)).toEqual([])

  // InputNumber PrimeVue membaca ketikan, bukan nilai yang ditempel.
  const limit = page.getByLabel('Batas waktu')
  await limit.click()
  await limit.press('Control+a')
  await limit.pressSequentially('120')
  await limit.blur()
  await page.getByRole('button', { name: 'Jalankan solver' }).click()
  const status = page.getByTestId('solver-status')
  await expect(status).toContainText(/Antre|Berjalan/)
  await expect(page.getByTestId('solver-outcome')).toContainText('Solver selesai', {
    timeout: 180_000,
  })
  await expect(status).toContainText(T7)
  await expect(page.getByTestId('solver-banner')).toBeVisible()
  expect(await serious(page)).toEqual([])

  await page.getByRole('button', { name: 'Terima semua' }).click()
  // Menerapkan ~200 usulan memakan 3-4 detik di backend, lalu dialog hasil baru terbuka setelah
  // refetch query terkait. Tunggu respons accept itu sendiri, jangan menghabiskan batas 5 detik
  // `expect` untuk kerja server; batas `expect` cukup untuk refetch dan render dialog.
  const accepted = page.waitForResponse(
    (res) =>
      /\/api\/v1\/solver-runs\/[^/]+\/accept$/.test(res.url()) && res.request().method() === 'POST',
    { timeout: 60_000 },
  )
  await page
    .getByRole('dialog', { name: 'Terima semua usulan?' })
    .getByRole('button', { name: 'Terima semua' })
    .click()
  expect((await accepted).status()).toBe(200)
  const result = page.getByTestId('solver-accept-result')
  await expect(result).toContainText(/Diterapkan \d+, ditolak 0/)
  await page
    .getByRole('dialog', { name: 'Hasil penerapan usulan' })
    .getByRole('button', { name: 'Tutup', exact: true })
    .last()
    .click()
  await expect(page.getByTestId('solver-banner')).toHaveCount(0)

  const after = await api.get<Summary>(`/api/v1/roster-periods/${period.id}/summary`)
  const emptyAfter = after.slots.required - after.slots.filled
  expect(emptyAfter).toBeLessThan(emptyBefore)

  // T7 tidak dapat diisi aturan mana pun; scheduler menghapusnya di panel agar periode bisa terbit.
  const t7 = await pairingByCode(api, period.id, T7)
  await api.dispose()
  await page.goto(`/periods/${period.id}/roster?pairing=${t7.id}`)
  const panel = page.getByTestId('pairing-panel')
  await expect(panel.getByRole('heading', { name: T7 })).toBeVisible()
  await panel.getByRole('button', { name: 'Hapus pairing' }).click()
  await page
    .getByRole('dialog', { name: `Hapus pairing ${T7}?` })
    .getByRole('button', { name: 'Hapus pairing' })
    .click()
  await expect(page.getByText(`Pairing ${T7} dihapus.`)).toBeVisible()
  await expect(panel).toHaveCount(0)
  await page.getByRole('button', { name: 'Terbitkan', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Terbitkan 2027-01?' })
    .getByRole('button', { name: 'Terbitkan', exact: true })
    .click()
  await expect(page.getByText('2027-01 diterbitkan.')).toBeVisible({ timeout: 30_000 })
  await page.close()

  const crew = await freshPage(browser)
  await signIn(crew, 'ad-1003')
  await crew.goto('/me?month=2027-01')
  await crew.getByRole('tab', { name: 'Agenda' }).click()
  await expect(crew.getByTestId('duty-card').first()).toBeVisible()
  await crew.close()
})
