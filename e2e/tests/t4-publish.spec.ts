import type { Page } from '@playwright/test'
import { apiAs, createSmallPeriod, resetDemoData } from '../support/api'
import { signIn } from '../support/auth'
import { fillSlotViaDialog, pairingPanel } from '../support/roster'
import { expect, test } from '../support/fixtures'

// T4 (PRD frontend 19, ADR 0002 butir 15): periode kecil dari fixture API. Scheduler: terbit
// ditolak selama kursi kosong, lalu berhasil setelah semua kursi diisi lewat dialog. Kru ad-1001
// (kapten di periode itu) sudah membuka /me sebelum terbit, menerima ROSTER_PUBLISHED pada
// polling berikutnya, membukanya, lalu melihat jadwal dan sisa batas jam.
let rosterUrl = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  const { period, pairing } = await createSmallPeriod(api, '2027-02', '2027-02')
  rosterUrl = `/periods/${period.id}/roster?pairing=${pairing.id}`
  await api.dispose()
})

async function publishAsScheduler(page: Page): Promise<void> {
  await signIn(page, 'scheduler1')
  await page.goto(rosterUrl)
  await expect(page.getByRole('heading', { level: 1, name: '2027-02' })).toBeVisible()

  await page.getByRole('button', { name: 'Terbitkan', exact: true }).click()
  const confirm = page.getByRole('dialog', { name: 'Terbitkan 2027-02?' })
  await expect(confirm).toContainText('6 kursi kosong')
  await confirm.getByRole('button', { name: 'Terbitkan', exact: true }).click()
  const blocked = page.getByTestId('publish-blocked')
  await expect(blocked).toBeVisible()
  await expect(blocked.getByTestId('violation-item').first()).toContainText('COMPLEMENT_INCOMPLETE')
  await page
    .getByRole('dialog', { name: 'Penerbitan ditolak' })
    .getByRole('button', { name: 'Tutup', exact: true })
    .first()
    .click()

  await fillSlotViaDialog(page, 'Kapten 1', 'AD-1001')
  for (const slot of ['Kopilot 1', 'Purser 1', 'Pramugari/a 1', 'Pramugari/a 2', 'Pramugari/a 3'])
    await fillSlotViaDialog(page, slot)
  await expect(page.getByTestId('stat-slots')).toHaveText('6 dari 6')
  await expect(pairingPanel(page).getByText('Kosong')).toHaveCount(0)

  await page.getByRole('button', { name: 'Terbitkan', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Terbitkan 2027-02?' })
    .getByRole('button', { name: 'Terbitkan', exact: true })
    .click()
  await expect(page.getByText('2027-02 diterbitkan.')).toBeVisible()
  await expect(page.locator('main').getByText('Terbit', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Terbitkan', exact: true })).toHaveCount(0)
}

test('the scheduler publishes after fixing; the crew member gets the notification and the schedule', async ({
  freshPage,
}) => {
  test.setTimeout(180_000)
  const crew = await freshPage()
  // Jam palsu yang tetap berjalan: polling 60 detik dapat dimajukan tanpa menunggu.
  await crew.clock.install()
  await signIn(crew, 'ad-1001')
  await expect(crew).toHaveURL(/\/me/)
  await expect(crew.getByText('Belum ada jadwal terbit')).toBeVisible()
  const bell = crew.getByTestId('notification-bell')
  await expect(bell).toHaveAttribute('aria-label', 'Notifikasi')

  const scheduler = await freshPage()
  await publishAsScheduler(scheduler)

  // Polling berikutnya (60 detik) memunculkan jumlah belum dibaca.
  await crew.clock.fastForward('01:05')
  await expect(bell).toHaveAttribute('aria-label', /^Notifikasi, [1-9]\d* belum dibaca$/)
  await bell.click()
  const item = crew.getByTestId('bell-item').first()
  await expect(item).toBeVisible()
  await item.click()

  await expect(crew).toHaveURL(/\/me\?month=2027-02/)
  await expect(crew.getByRole('heading', { level: 2, name: /februari 2027/i })).toBeVisible()
  // Kartu mengikuti daftar dari API (label apa adanya); periksa tiga jendela PRD.
  const limits = crew.getByTestId('limit-card')
  for (const label of [
    'Jam terbang 7 hari',
    'Jam terbang bulan Februari 2027',
    'Jam terbang tahun 2027',
  ])
    await expect(limits.getByRole('heading', { name: label })).toBeVisible()
  // Layar lebar membuka tab Kalender; tab Agenda memuat data yang sama.
  // Sel kalender memakai kode pendek (P2702-001 → 001); kode lengkap ada di kartu duty Agenda.
  await expect(crew.getByTestId('calendar-cell-2027-02-10')).toContainText('001')
  await crew.getByRole('tab', { name: 'Agenda' }).click()
  await expect(crew.getByTestId('duty-card').filter({ hasText: 'P2702-001' })).toBeVisible()
  await expect(bell).toHaveAttribute('aria-label', 'Notifikasi')
})
