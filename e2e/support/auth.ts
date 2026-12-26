import { expect, type Page } from '@playwright/test'
import { e2eEnv } from './env'

export async function loginViaUi(
  page: Page,
  username: string,
  password = e2eEnv.demoPassword(),
): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
}

export async function logoutViaUi(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Keluar' }).click()
  await expect(page).toHaveURL(/\/login$/)
}

/** Masuk dan tunggu sampai aplikasi meninggalkan /login, sebelum langkah berikutnya bernavigasi. */
export async function signIn(page: Page, username: string): Promise<void> {
  await loginViaUi(page, username)
  await expect(page).not.toHaveURL(/\/login/)
}

/** Seperti signIn, untuk akun ADMIN yang kata sandinya terpisah dari akun demo. */
export async function signInAdmin(page: Page): Promise<void> {
  await loginViaUi(page, e2eEnv.adminUser(), e2eEnv.adminPassword())
  await expect(page).not.toHaveURL(/\/login/)
}
