import type { Page } from '@playwright/test'
import { apiAs, periodByName, resetDemoData } from '../support/api'
import { signIn, signInAdmin } from '../support/auth'
import { expect, test } from '../support/fixtures'

// v1.4.1: di layar ponsel 375 px halaman scheduler dan admin tidak boleh menggulir mendatar. Tabel
// dan papan kru yang lebar menggulir di dalam wadahnya sendiri, bukan melebarkan seluruh halaman.
let periodId = ''

test.use({ viewport: { width: 375, height: 740 } })

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  periodId = (await periodByName(api, '2027-01')).id
  await api.dispose()
})

async function open(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await expect(page.locator('main h1').first()).toBeVisible()
  await expect(page.locator('.p-skeleton')).toHaveCount(0, { timeout: 15_000 })
}

/** Lebar halaman yang melebihi viewport, dalam piksel. */
function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

/** Mengunjungi tiap halaman dan mengembalikan yang menggulir mendatar beserta lebihnya. */
async function overflowing(page: Page, paths: string[]): Promise<string[]> {
  const found: string[] = []
  for (const path of paths) {
    await open(page, path)
    const extra = await pageOverflow(page)
    if (extra > 0) found.push(`${path}: +${extra}px`)
  }
  return found
}

test('scheduler pages do not scroll sideways at 375 px', async ({ page }) => {
  await signIn(page, 'scheduler1')
  const found = await overflowing(page, [
    '/periods',
    `/periods/${periodId}/roster`,
    `/periods/${periodId}/roster?view=board`,
    `/periods/${periodId}/violations`,
    `/periods/${periodId}/solver`,
    '/leave',
    '/swaps',
    '/crew',
    `/flights?period=${periodId}`,
    '/reference',
    '/audit',
    `/reports/workload?period=${periodId}`,
    '/notifications',
  ])
  expect(found).toEqual([])
})

test('admin pages do not scroll sideways at 375 px', async ({ page }) => {
  await signInAdmin(page)
  expect(await overflowing(page, ['/users', '/audit'])).toEqual([])
})

test('the wide pairing table scrolls inside its own box', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await open(page, `/periods/${periodId}/roster`)
  const table = page.getByRole('table').first()
  await expect(table.getByRole('button', { name: /^P2701-/ }).first()).toBeVisible()
  const box = page.locator('.p-datatable-table-container').first()
  const sizes = await box.evaluate((el) => ({
    scroll: el.scrollWidth,
    client: el.clientWidth,
    overflowX: getComputedStyle(el).overflowX,
  }))
  // Tabel lebih lebar dari layar, jadi wadahnya yang menggulir; halamannya tidak.
  expect(sizes.scroll).toBeGreaterThan(sizes.client)
  expect(['auto', 'scroll']).toContain(sizes.overflowX)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})
