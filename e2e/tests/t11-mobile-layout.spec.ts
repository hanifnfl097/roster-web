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

// v1.4.2: PrimeVue Chart memuat chart.js secara dinamis. Selama pustaka itu belum tiba, kanvasnya
// masih berukuran bawaan 300 x 150; tinggi wadah yang besar sempat menariknya selebar ribuan piksel.
test('the workload chart stays within the screen while chart.js is still loading', async ({
  page,
}) => {
  await signIn(page, 'scheduler1')
  let release: () => void = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  let markRequested: () => void = () => {}
  const requested = new Promise<void>((resolve) => (markRequested = resolve))
  await page.route(
    // Vite menamai chunk chart.js/auto "auto-<hash>.js", baik di dev maupun di build.
    (url) => /\/auto-[\w-]+\.js$/.test(url.pathname),
    async (route) => {
      markRequested()
      await held
      await route.continue()
    },
  )
  await page.goto(`/reports/workload?period=${periodId}`)
  // Pastikan chart.js benar-benar tertahan, supaya tes ini tidak lulus tanpa menguji apa pun.
  await requested
  const canvas = page.getByTestId('workload-chart').locator('canvas')
  await expect(canvas).toBeAttached()
  // Wadahnya cukup tinggi untuk memicu pelebaran lama: kanvas 2:1 setinggi wadah > lebar layar.
  const boxHeight = await page
    .getByTestId('workload-chart')
    .locator('.canvas')
    .evaluate((el) => el.getBoundingClientRect().height)
  expect(boxHeight * 2).toBeGreaterThan(375)
  const width = await canvas.evaluate((el) => el.getBoundingClientRect().width)
  expect(width).toBeLessThanOrEqual(375)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)

  release()
  // Setelah chart.js tiba, grafik tergambar selebar wadahnya dan halaman tetap tidak melebar.
  await expect(canvas).toHaveAttribute('style', /width/)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})
