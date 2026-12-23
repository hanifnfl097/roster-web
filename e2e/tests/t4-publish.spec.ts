import { expect, test } from '@playwright/test'
import { apiAs, createSmallPeriod, resetDemoData } from '../support/api'
import { signIn } from '../support/auth'
import { fillSlotViaDialog, pairingPanel } from '../support/roster'

// T4 bagian scheduler (PRD frontend 19, ADR 0002 butir 15): periode kecil dari fixture API.
// Terbit ditolak selama kursi kosong, lalu berhasil setelah semua kursi diisi lewat dialog.
let rosterUrl = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  const { period, pairing } = await createSmallPeriod(api, '2027-02', '2027-02')
  rosterUrl = `/periods/${period.id}/roster?pairing=${pairing.id}`
  await api.dispose()
})

test('publishing is refused with its reasons, then succeeds once every seat is filled', async ({
  page,
}) => {
  test.setTimeout(120_000)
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

  for (const slot of [
    'Kapten 1',
    'Kopilot 1',
    'Purser 1',
    'Pramugari/a 1',
    'Pramugari/a 2',
    'Pramugari/a 3',
  ])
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
})
