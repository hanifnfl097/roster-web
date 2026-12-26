import type { Locator, Page } from '@playwright/test'
import { apiAs, pairingByCode, periodByName, resetDemoData } from '../support/api'
import { signIn } from '../support/auth'
import { assignDialog, pairingPanel, pickCandidate } from '../support/roster'
import { expect, test } from '../support/fixtures'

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

/** Nomor pegawai pertama (AD-nnnn) di teks sebuah elemen. */
async function employeeNo(target: Locator): Promise<string> {
  const found = (await target.innerText()).match(/AD-\d+/)?.[0]
  if (!found) throw new Error(`Tidak ada nomor pegawai di ${target.toString()}`)
  return found
}

test('a stale replace shows the conflict dialog and reload shows the latest crew', async ({
  freshPage,
}) => {
  const first = await freshPage()
  const second = await freshPage()
  for (const page of [first, second]) {
    await signIn(page, 'scheduler1')
    await page.goto(rosterUrl)
    await expect(pairingPanel(page).getByRole('heading', { name: 'P2701-001' })).toBeVisible()
  }
  const slot = (page: Page) =>
    pairingPanel(page).getByTestId('slot-row').filter({ hasText: 'Kapten 1' })
  await expect(slot(first)).toContainText(/AD-\d+/)
  const before = await employeeNo(slot(first))

  await slot(first)
    .getByRole('button', { name: /^Ganti / })
    .click()
  await pickCandidate(first)
  const chosen = await employeeNo(assignDialog(first).getByRole('row', { selected: true }))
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
  await expect(slot(second)).toContainText(chosen)
  await expect(slot(second)).not.toContainText(before)
})
