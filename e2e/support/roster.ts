import { expect, type Locator, type Page } from '@playwright/test'

/** Langkah UI roster yang dipakai beberapa skenario. */
export function pairingPanel(page: Page): Locator {
  return page.getByTestId('pairing-panel')
}

export function assignDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: /^(Pilih kru untuk|Ganti kru di) / })
}

/** Memilih baris kandidat berdasarkan nomor pegawai, atau kandidat pertama yang tidak ditolak. */
export async function pickCandidate(page: Page, employeeNo?: string): Promise<void> {
  const table = assignDialog(page).getByRole('table', { name: 'Kandidat kru' })
  const rows = table.locator('tbody').getByRole('row')
  await expect(rows.first()).toContainText(/AD-\d+/)
  // Tanpa nomor pegawai: kandidat pertama yang tidak ditandai "Tidak layak". Sejak v1.1.0 mode Ganti
  // juga punya tanda kelayakan untuk slot yang diganti (ADR 0002 butir 63).
  const row = employeeNo
    ? rows.filter({ hasText: employeeNo })
    : rows.filter({ hasNotText: 'Tidak layak' }).first()
  await row.click()
}

/** Mengisi satu kursi kosong lewat dialog: kandidat layak pertama, dry-run, lalu simpan. */
export async function fillSlotViaDialog(
  page: Page,
  slotLabel: string,
  employeeNo?: string,
): Promise<void> {
  await pairingPanel(page)
    .getByRole('button', { name: `Tugaskan kru ke ${slotLabel}` })
    .click()
  const dialog = assignDialog(page)
  await pickCandidate(page, employeeNo)
  await expect(dialog.getByText(/^Boleh ditugaskan/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Tugaskan', exact: true }).click()
  await expect(dialog).toBeHidden()
}
