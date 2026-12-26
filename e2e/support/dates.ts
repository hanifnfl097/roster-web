import { expect, type Locator } from '@playwright/test'

/**
 * Mengetik tanggal `dd/mm/yyyy` ke DateField (ADR 0002 butir 69), lalu menutup kalendernya dengan
 * Escape. Kalender terbuka saat isian mendapat fokus; Escape saat kalender terbuka hanya menutup
 * kalender, sedangkan Escape tanpa kalender akan menutup dialog, jadi kalender dipastikan terbuka
 * dulu.
 */
export async function fillDate(field: Locator, ddmmyyyy: string): Promise<void> {
  const calendar = field.page().locator('.p-datepicker-panel')
  await field.fill(ddmmyyyy)
  await expect(calendar).toBeVisible()
  await field.press('Escape')
  await expect(calendar).toHaveCount(0)
  await expect(field).toHaveValue(ddmmyyyy)
}
