import { expect, test } from '@playwright/test'
import { apiAs, pairingByCode, periodByName, resetDemoData } from '../support/api'
import { signIn } from '../support/auth'
import { assignDialog, pairingPanel, pickCandidate } from '../support/roster'

// T8 (PRD frontend 19): dua tab mengganti kru di slot yang sama. Tab kedua mendapat 409 dan dialog
// konflik; tidak ada yang disimpan otomatis, dan Muat ulang menampilkan kru terbaru.
let rosterUrl = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  const period = await periodByName(api, '2027-01')
  const pairing = await pairingByCode(api, period.id, 'P2701-001')
  rosterUrl = `/periods/${period.id}/roster?pairing=${pairing.id}`
  await api.dispose()
})

test('a stale replace shows the conflict dialog and reload shows the latest crew', async ({
  browser,
}) => {
  const first = await (await browser.newContext()).newPage()
  const second = await (await browser.newContext()).newPage()
  for (const page of [first, second]) {
    await signIn(page, 'scheduler1')
    await page.goto(rosterUrl)
    await expect(pairingPanel(page).getByRole('heading', { name: 'P2701-001' })).toBeVisible()
  }
  const slot = (page: typeof first) =>
    pairingPanel(page).getByTestId('slot-row').filter({ hasText: 'Kapten 1' })
  const before = (await slot(first).locator('.slot-crew').innerText()).trim()

  await slot(first)
    .getByRole('button', { name: /^Ganti / })
    .click()
  await pickCandidate(first)
  const chosen = (
    await assignDialog(first).getByRole('row', { selected: true }).locator('td').first().innerText()
  ).trim()
  await assignDialog(first).getByRole('button', { name: 'Ganti', exact: true }).click()
  await expect(first.getByText('Penugasan diganti.')).toBeVisible()
  await expect(slot(first)).not.toContainText(before)

  await slot(second)
    .getByRole('button', { name: /^Ganti / })
    .click()
  await pickCandidate(second)
  await assignDialog(second).getByRole('button', { name: 'Ganti', exact: true }).click()
  const conflict = second.getByRole('dialog', { name: 'Data sudah diubah orang lain' })
  await expect(conflict).toBeVisible()
  await expect(conflict).toContainText('tidak ada yang disimpan otomatis')
  await conflict.getByRole('button', { name: 'Muat ulang data' }).click()
  await expect(conflict).toBeHidden()
  await expect(slot(second)).toContainText(chosen.split('(')[0]?.trim() ?? chosen)
})
