import { expect, test, type Browser, type Page } from '@playwright/test'
import { apiAs, periodByName, resetDemoData } from '../support/api'
import { serious } from '../support/a11y'
import { freshPage, loginViaUi, signIn } from '../support/auth'
import { e2eEnv } from '../support/env'

// PRD frontend 18 dan 22: axe pada semua halaman utama setiap peran, dan konsol bebas pelanggaran
// CSP. CSP hanya berlaku bila web disajikan nginx (E2E_BASE_URL ke citra web); terhadap Vite dev
// tidak ada header CSP sehingga pemeriksaan itu lulus dengan sendirinya.
let periodId = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  periodId = (await periodByName(api, '2027-01')).id
  // Satu kejadian dengan dokumen after, agar rincian audit menampilkan tabel sebelum/sesudah.
  await api.post('/api/v1/roster-periods', {
    name: '2027-09',
    startDate: '2027-09-01',
    endDate: '2027-09-28',
  })
  await api.dispose()
})

/** Mencatat pelanggaran CSP lewat event securitypolicyviolation dan pesan konsol. */
async function watchCsp(page: Page): Promise<string[]> {
  const found: string[] = []
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`)
    })
  })
  page.on('console', (msg) => {
    const text = msg.text()
    if (msg.type() === 'error' && /Content Security Policy|CSP violation/i.test(text))
      found.push(text)
  })
  return found
}

async function visit(page: Page, path: string, ready?: (page: Page) => Promise<void>) {
  await page.goto(path)
  await expect(page.locator('main h1').first()).toBeVisible()
  await expect(page.locator('.p-skeleton')).toHaveCount(0, { timeout: 15_000 })
  if (ready) await ready(page)
  expect(await serious(page), path).toEqual([])
}

async function asRole(browser: Browser, username: string, password?: string) {
  const page = await freshPage(browser)
  const csp = await watchCsp(page)
  if (password) {
    await loginViaUi(page, username, password)
    await expect(page).not.toHaveURL(/\/login/)
  } else {
    await signIn(page, username)
  }
  return { page, csp }
}

test('the login page has no CSP violations', async ({ browser }) => {
  const page = await freshPage(browser)
  const csp = await watchCsp(page)
  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Masuk', exact: true })).toBeVisible()
  expect(await serious(page)).toEqual([])
  expect(csp).toEqual([])
})

test('every scheduler page passes axe without CSP violations', async ({ browser }) => {
  test.setTimeout(180_000)
  const { page, csp } = await asRole(browser, 'scheduler1')
  await visit(page, '/periods')
  await visit(page, `/periods/${periodId}/roster`)
  await visit(page, `/periods/${periodId}/roster?view=board`)
  await visit(page, `/periods/${periodId}/violations`)
  await visit(page, `/periods/${periodId}/solver`)
  await visit(page, '/leave')
  await visit(page, '/swaps')
  await visit(page, '/crew')
  await visit(page, `/flights?period=${periodId}`)
  await visit(page, '/reference')
  await visit(page, '/reference?tab=types')
  await visit(page, '/audit?action=PERIOD_CREATED', async (p) => {
    await p
      .getByRole('button', { name: /^Buka rincian/ })
      .first()
      .click()
    await expect(p.getByTestId('audit-detail').locator('table')).toBeVisible()
  })
  await visit(page, `/reports/workload?period=${periodId}`, async (p) => {
    await expect(p.getByTestId('workload-chart').locator('canvas')).toBeVisible()
  })
  await visit(page, '/notifications')
  expect(csp).toEqual([])
  await page.close()
})

test('every admin page passes axe without CSP violations', async ({ browser }) => {
  const { page, csp } = await asRole(browser, e2eEnv.adminUser(), e2eEnv.adminPassword())
  await visit(page, '/periods')
  await visit(page, '/crew')
  await visit(page, '/users')
  await visit(page, '/audit')
  await visit(page, `/reports/workload?period=${periodId}`)
  expect(csp).toEqual([])
  await page.close()
})

test('every crew page passes axe without CSP violations', async ({ browser }) => {
  const { page, csp } = await asRole(browser, 'ad-1003')
  await visit(page, '/me?month=2027-01')
  await visit(page, '/me/leave')
  await visit(page, '/me/swaps')
  await visit(page, '/notifications')
  expect(csp).toEqual([])
  await page.close()
})
