import { expect, test } from '@playwright/test'
import { apiAs, createPublishedPeriod, notificationsOf, resetDemoData } from '../support/api'
import { signIn } from '../support/auth'
import { assignDialog, pairingPanel, pickCandidate } from '../support/roster'

// T5 (PRD frontend 19): scheduler mengganti AD-1001 di periode yang sudah terbit. Alasan wajib
// (kurang dari 5 karakter ditolak), AD-1001 menerima ASSIGNMENT_CHANGED, dan log audit mencatat
// perubahannya. Periode dari fixture API (ADR 0002 butir 15).
let periodId = ''
let rosterUrl = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  const { period, pairing } = await createPublishedPeriod(api, '2027-03', '2027-03')
  periodId = period.id
  rosterUrl = `/periods/${period.id}/roster?pairing=${pairing.id}`
  await api.dispose()
})

test('replacing a crew member in a published period needs a reason and notifies them', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await signIn(page, 'scheduler1')
  await page.goto(rosterUrl)
  await expect(page.locator('main').getByText('Terbit', { exact: true })).toBeVisible()
  const slot = pairingPanel(page).getByTestId('slot-row').filter({ hasText: 'Kapten 1' })
  await expect(slot).toContainText('AD-1001')

  await slot.getByRole('button', { name: /^Ganti / }).click()
  const dialog = assignDialog(page)
  // Kandidat untuk slot terisi membawa tanda kelayakan; penghuni slot tidak ditawarkan.
  const candidates = dialog.getByRole('table', { name: 'Kandidat kru' })
  await expect(candidates.locator('tbody tr').first()).toContainText(/Layak|Tidak layak/)
  await expect(candidates).not.toContainText('AD-1001')
  await pickCandidate(page)
  const submit = dialog.getByRole('button', { name: 'Ganti', exact: true })
  const reason = dialog.getByRole('textbox', { name: 'Alasan perubahan' })

  await reason.fill('abc')
  await reason.blur()
  await expect(dialog.getByText('Alasan minimal 5 karakter.')).toBeVisible()
  await expect(submit).toBeDisabled()

  await reason.fill('Kru sakit, diganti cadangan')
  await reason.blur()
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page.getByText('Penugasan diganti.')).toBeVisible()
  await expect(slot).not.toContainText('AD-1001')

  // Notifikasi dan audit dicek lewat API; tampilan notifikasi diuji di bawah sebagai ad-1001.
  await expect
    .poll(async () => (await notificationsOf('ad-1001')).map((n) => n.type))
    .toContain('ASSIGNMENT_CHANGED')
  const api = await apiAs('scheduler1')
  try {
    const audit = await api.get<{ content: { action: string }[] }>(
      `/api/v1/audit-events?periodId=${periodId}&size=50`,
    )
    expect(audit.content.map((e) => e.action)).toContain('ASSIGNMENT_UPDATED')
  } finally {
    await api.dispose()
  }
})

test('the replaced crew member sees the change in the notifications page', async ({ page }) => {
  await signIn(page, 'ad-1001')
  await page.goto('/notifications?unread=true')
  const items = page.getByTestId('notification-item')
  await expect(items.first()).toBeVisible()
  const count = await items.count()
  await items.first().click()
  await expect(page).toHaveURL(/\/me\?month=2027-03/)

  await page.goto('/notifications?unread=true')
  await expect(page.getByTestId('notification-item')).toHaveCount(count - 1)
  await page.getByRole('button', { name: 'Tandai semua dibaca' }).click()
  await expect(page.getByText('Tidak ada notifikasi yang belum dibaca.')).toBeVisible()
  await expect(page.getByTestId('notification-bell')).toHaveAttribute('aria-label', 'Notifikasi')
})
