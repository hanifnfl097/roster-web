import { apiAs, pairingByCode, periodByName, resetDemoData } from '../support/api'
import { signIn } from '../support/auth'
import { assignDialog, pairingPanel, pickCandidate } from '../support/roster'
import { expect, test } from '../support/fixtures'

// T3 (PRD frontend 19): penugasan dengan dry-run. AD-1003 ke P2701-T1-6 sebagai kapten melewati
// batas jam terbang 7 hari pada seed (FLIGHT_TIME_7D_EXCEEDED); kandidat layak tersimpan.
let rosterUrl = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  const period = await periodByName(api, '2027-01')
  const pairing = await pairingByCode(api, period.id, 'P2701-T1-6')
  rosterUrl = `/periods/${period.id}/roster?pairing=${pairing.id}`
  await api.dispose()
})

test('a rule violation blocks the assignment; an eligible candidate is saved', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await page.goto(rosterUrl)
  const panel = pairingPanel(page)
  await expect(panel.getByRole('heading', { name: 'P2701-T1-6' })).toBeVisible()

  await panel.getByRole('button', { name: 'Tugaskan kru ke Kapten 1' }).click()
  const dialog = assignDialog(page)
  await expect(dialog).toBeVisible()
  const table = dialog.getByRole('table', { name: 'Kandidat kru' })
  await expect(table.getByRole('row').filter({ hasText: 'AD-1003' })).toContainText('Tidak layak')

  await pickCandidate(page, 'AD-1003')
  await expect(dialog.getByText('Tidak boleh ditugaskan karena pelanggaran berikut.')).toBeVisible()
  await expect(
    dialog.getByTestId('violation-item').filter({ hasText: 'FLIGHT_TIME_7D_EXCEEDED' }),
  ).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Tugaskan', exact: true })).toBeDisabled()

  await pickCandidate(page, 'AD-1001')
  await expect(dialog.getByText(/^Boleh ditugaskan/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Tugaskan', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Penugasan disimpan.')).toBeVisible()
  await expect(panel.getByTestId('slot-row').filter({ hasText: 'Kapten 1' })).toContainText(
    'AD-1001',
  )
})
