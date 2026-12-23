import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { apiAs, createPublishedPeriod, resetDemoData } from '../support/api'
import { signIn } from '../support/auth'

// T6 bagian FM2 (PRD frontend 19): jadwal dan sisa batas jam kru, unduhan .ics, tampilan ponsel
// 375 px tanpa gulir mendatar, dan aksesibilitas /me serta /notifications.
test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  await createPublishedPeriod(api, '2027-04', '2027-04')
  await api.dispose()
})

async function serious(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
}

async function noHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test('the crew member sees the month, the limits and downloads the calendar', async ({ page }) => {
  await signIn(page, 'ad-1001')
  await page.goto('/me?month=2027-04')
  await expect(page.getByRole('heading', { level: 2, name: /april 2027/i })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: /^Batas jam terbang per 30 Apr 2027$/ }),
  ).toBeVisible()
  await expect(
    page.getByTestId('limit-card').getByRole('heading', { name: 'Jam terbang 7 hari' }),
  ).toBeVisible()

  const cell = page.getByTestId('calendar-cell-2027-04-10')
  await expect(cell).toContainText('P2702-001')
  await cell.click()
  const sheet = page.getByTestId('day-sheet')
  await expect(sheet.getByTestId('duty-card')).toContainText('CGK → SUB → CGK')
  // Memilih hari menjadikannya asOf batas jam.
  await expect(
    page.getByRole('heading', { name: 'Batas jam terbang per 10 Apr 2027' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  expect(await serious(page)).toEqual([])

  await page.getByRole('tab', { name: 'Agenda' }).click()
  await expect(page.getByTestId('duty-card')).toContainText('AD901')
  expect(await serious(page)).toEqual([])

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Unduh kalender (.ics)' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('jadwal-2027-04.ics')
  const ics = await readFile(await download.path(), 'utf8')
  expect(ics).toContain('BEGIN:VCALENDAR')
  expect(ics).toContain('P2702-001')
})

test.describe('phone', () => {
  test.use({ viewport: { width: 375, height: 740 } })

  test('/me and /notifications fit a 375 px screen and the menu opens as a drawer', async ({
    page,
  }) => {
    await signIn(page, 'ad-1001')
    await page.goto('/me?month=2027-04')
    // Layar sempit membuka tab Agenda.
    await expect(page.getByRole('tab', { name: 'Agenda', selected: true })).toBeVisible()
    await expect(page.getByTestId('duty-card')).toBeVisible()
    await noHorizontalScroll(page)

    await page.getByRole('button', { name: 'Buka menu navigasi' }).click()
    const drawer = page.getByRole('dialog', { name: 'Navigasi utama' })
    await expect(drawer.getByRole('link', { name: 'Jadwal saya' })).toBeVisible()
    await page.keyboard.press('Escape')

    await page.goto('/notifications')
    await expect(page.getByTestId('notification-item').first()).toBeVisible()
    await noHorizontalScroll(page)
    expect(await serious(page)).toEqual([])
  })
})
