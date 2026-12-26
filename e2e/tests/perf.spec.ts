import type { Page } from '@playwright/test'
import { signIn } from '../support/auth'
import { expect, test } from '../support/fixtures'

// Waktu muat pada 4G tersimulasi (PRD frontend 22): login dan /me harus siap di bawah 3 detik, dan
// pustaka grafik tidak terunduh di luar halaman laporan. Dilewati kecuali E2E_PERF=1, dan bermakna
// hanya terhadap citra web (nginx, gzip): E2E_BASE_URL=http://localhost:8081.
// Profil jaringan sama dengan "Slow 4G" Lighthouse: RTT 150 ms, unduh 1,6 Mbit/s, unggah 750 kbit/s.
test.skip(!process.env.E2E_PERF, 'Setel E2E_PERF=1 untuk mengukur waktu muat')

const BUDGET_MS = 3000
const FOUR_G = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
}
const CHART_LIBRARY = /registerables|CategoryScale/

interface Measure {
  readyMs: number
  domContentLoadedMs: number
  transferKb: number
  chartLibraryLoaded: boolean
}

/** Mencatat apakah ada skrip chart.js yang terunduh; loaded() menunggu semua isi respons terbaca. */
function watchChartLibrary(page: Page): { loaded: () => Promise<boolean> } {
  const checks: Promise<boolean>[] = []
  page.on('response', (res) => {
    if (!res.url().endsWith('.js')) return
    checks.push(
      res
        .text()
        .then((body) => CHART_LIBRARY.test(body))
        .catch(() => false),
    )
  })
  return { loaded: async () => (await Promise.all(checks)).some(Boolean) }
}

/** Kunjungan pertama (cache mati) dengan throttling; siap = judul halaman tampil dan kerangka hilang. */
async function coldLoad(
  page: Page,
  path: string,
  ready: (page: Page) => Promise<void>,
): Promise<Measure> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', FOUR_G)
  let transfer = 0
  cdp.on('Network.loadingFinished', (e: { encodedDataLength: number }) => {
    transfer += e.encodedDataLength
  })
  const chart = watchChartLibrary(page)
  const start = Date.now()
  await page.goto(path)
  await ready(page)
  const readyMs = Date.now() - start
  const domContentLoadedMs = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    return Math.round(nav.domContentLoadedEventEnd)
  })
  await cdp.send('Network.emulateNetworkConditions', {
    ...FOUR_G,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  })
  return {
    readyMs,
    domContentLoadedMs,
    transferKb: Math.round(transfer / 1024),
    chartLibraryLoaded: await chart.loaded(),
  }
}

function report(name: string, m: Measure): void {
  test.info().annotations.push({
    type: 'perf',
    description: `${name}: siap ${m.readyMs} ms, DOMContentLoaded ${m.domContentLoadedMs} ms, transfer ${m.transferKb} kB`,
  })
  // Angka dicetak agar bisa disalin ke docs/FINAL_REPORT.md.
  process.stdout.write(
    `[perf] ${name}: ready=${m.readyMs}ms dcl=${m.domContentLoadedMs}ms transfer=${m.transferKb}kB` +
      '\n',
  )
}

test('the login page is ready within 3 s on 4G', async ({ page }) => {
  const m = await coldLoad(page, '/login', async (p) => {
    await expect(p.getByRole('button', { name: 'Masuk', exact: true })).toBeVisible()
  })
  report('/login', m)
  expect(m.chartLibraryLoaded).toBe(false)
  expect(m.readyMs).toBeLessThan(BUDGET_MS)
})

test('/me is ready within 3 s on 4G after a reload', async ({ page }) => {
  await signIn(page, 'ad-1003')
  await page.goto('/me')
  await expect(page.locator('main h1').first()).toBeVisible()
  const m = await coldLoad(page, '/me', async (p) => {
    await expect(p.locator('main h1').first()).toBeVisible()
    await expect(p.locator('.p-skeleton')).toHaveCount(0, { timeout: 15_000 })
  })
  report('/me', m)
  expect(m.chartLibraryLoaded).toBe(false)
  expect(m.readyMs).toBeLessThan(BUDGET_MS)
})

test('the chart library loads on the workload report only', async ({ page }) => {
  await signIn(page, 'scheduler1')
  const chart = watchChartLibrary(page)
  await page.goto('/periods')
  await expect(page.locator('main h1').first()).toBeVisible()
  expect(await chart.loaded()).toBe(false)
  await page.getByRole('link', { name: 'Laporan' }).click()
  await expect(page.getByTestId('workload-chart').locator('canvas')).toBeVisible()
  expect(await chart.loaded()).toBe(true)
})
