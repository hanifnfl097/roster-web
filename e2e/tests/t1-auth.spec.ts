import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { resetDemoData } from '../support/api'
import { loginViaUi, logoutViaUi } from '../support/auth'

// T1 (PRD frontend 19): login per peran, login salah, rute terlarang, keluar membersihkan sesi.
test.beforeAll(async () => {
  await resetDemoData()
})

for (const { username, role, home } of [
  { username: 'scheduler1', role: 'Scheduler', home: /\/roster$/ },
  { username: 'admin', role: 'Admin', home: /\/roster$/ },
  { username: 'ad-1001', role: 'Kru', home: /\/me$/ },
]) {
  test(`${username} lands on the home page of the role`, async ({ page }) => {
    await loginViaUi(page, username)
    await expect(page).toHaveURL(home)
    await expect(page.getByTestId('current-user')).toContainText(username)
    await expect(page.getByTestId('current-user')).toContainText(role)
    await logoutViaUi(page)
  })
}

test('a wrong username and a wrong password show the same message', async ({ page }) => {
  await loginViaUi(page, 'tidak-ada-akun', 'salah-sekali-123')
  const alert = page.getByTestId('login-error')
  await expect(alert).toBeVisible()
  const unknownUser = await alert.innerText()

  await loginViaUi(page, 'scheduler2', 'salah-sekali-123')
  await expect(alert).toBeVisible()
  expect(await alert.innerText()).toBe(unknownUser)
  await expect(page).toHaveURL(/\/login$/)
})

test('a forbidden route shows the access denied page', async ({ page }) => {
  await loginViaUi(page, 'ad-1001')
  await expect(page).toHaveURL(/\/me$/)
  await page.goto('/users')
  await expect(page).toHaveURL(/\/forbidden$/)
  await expect(page.getByRole('heading', { name: 'Tidak diizinkan' })).toBeVisible()
})

test('logout clears the session and back does not reopen protected pages', async ({ page }) => {
  await loginViaUi(page, 'scheduler1')
  await expect(page).toHaveURL(/\/roster$/)

  const stored = await page.evaluate(() => ({
    local: Object.keys(window.localStorage),
    session: Object.keys(window.sessionStorage),
    refresh: window.sessionStorage.getItem('roster.refresh') !== null,
    url: window.location.href,
  }))
  expect(stored.local.filter((key) => /token|refresh|access/i.test(key))).toEqual([])
  expect(stored.refresh).toBe(true)
  expect(stored.url).not.toMatch(/token/i)

  // Satu halaman terlindungi lagi di riwayat, supaya tombol kembali punya tujuan terlindungi.
  await page.goto('/notifications')
  await expect(page.getByRole('heading', { level: 1, name: 'Notifikasi' })).toBeVisible()

  await logoutViaUi(page)
  expect(await page.evaluate(() => window.sessionStorage.getItem('roster.refresh'))).toBeNull()
  await page.goBack()
  // /roster mengalihkan ke roster periode terbaru (FM1), jadi tujuan kembali adalah salah satunya.
  await expect(page).toHaveURL(
    /\/login\?redirect=(%2F|\/)(periods(%2F|\/)[0-9a-f-]{36}(%2F|\/))?roster$/,
  )
  await expect(page.getByRole('heading', { name: 'Masuk' })).toBeVisible()
})

test('a reload restores the session from the refresh token', async ({ page }) => {
  await loginViaUi(page, 'scheduler1')
  await expect(page).toHaveURL(/\/roster$/)
  await page.reload()
  await expect(page).toHaveURL(/\/roster$/)
  await expect(page.getByTestId('current-user')).toContainText('scheduler1')
})

test('the login page and the app shell have no serious accessibility violations', async ({
  page,
}) => {
  await page.goto('/login')
  const login = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(login.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
    [],
  )

  await loginViaUi(page, 'scheduler1')
  await expect(page).toHaveURL(/\/roster$/)
  const shell = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(shell.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
    [],
  )
})
