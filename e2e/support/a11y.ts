import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Pelanggaran axe WCAG 2 A/AA berdampak serius atau kritis (PRD frontend 18). */
export async function serious(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
}

/** Halaman tidak boleh menggulir mendatar (layar ponsel 375 px). */
export async function noHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}
