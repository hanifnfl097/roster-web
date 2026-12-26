import type { Page } from '@playwright/test'
import { apiAs, periodByName, resetDemoData } from '../support/api'
import { signIn, signInAdmin } from '../support/auth'
import { expect, test, type FreshPage } from '../support/fixtures'

// Temuan audit UI v1.1.1 yang tidak diperiksa axe, diukur langsung di peramban: kontras garis
// input (WCAG 1.4.11), cincin fokus input (2.4.7), ukuran target (2.5.8), spanduk tablet (PRD
// frontend tata letak 768 sampai 1279 px), dan teks minimal 12 px di panel pairing.
let rosterUrl = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  try {
    const period = await periodByName(api, '2027-01')
    const pairings = await api.get<{ content: { id: string; code: string }[] }>(
      `/api/v1/pairings?periodId=${period.id}&size=100`,
    )
    const full = pairings.content.find((p) => p.code === 'P2701-001') ?? pairings.content[0]
    rosterUrl = `/periods/${period.id}/roster?pairing=${full?.id}`
  } finally {
    await api.dispose()
  }
})

/** Halaman baru selebar `width` yang sudah masuk sebagai `username`. */
async function pageAs(freshPage: FreshPage, username: string, width: number): Promise<Page> {
  const page = await freshPage({ viewport: { width, height: 800 } })
  await signIn(page, username)
  return page
}

/** Rasio kontras WCAG dua warna CSS rgb()/rgba(). */
function contrast(a: string, b: string): number {
  const lum = (css: string) => {
    const [r, g, bl] = (css.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
      const c = Number(v) / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (bl ?? 0)
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)
}

test('form fields have a 3:1 border and a 2 px focus ring', async ({ freshPage }) => {
  const page = await pageAs(freshPage, 'scheduler1', 1366)
  await page.goto('/audit')
  const actor = page.getByLabel('Pelaku', { exact: true })
  await expect(actor).toBeVisible()
  const { border, background } = await actor.evaluate((el) => {
    const s = getComputedStyle(el)
    return { border: s.borderTopColor, background: s.backgroundColor }
  })
  expect(contrast(border, background)).toBeGreaterThanOrEqual(3)

  await actor.focus()
  await page.keyboard.press('Tab')
  const ring = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement as Element)
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }
  })
  expect(ring.style).not.toBe('none')
  expect(ring.width).toBeGreaterThanOrEqual(2)
})

test('the error count button is at least 24 px and panel text at least 12 px', async ({
  freshPage,
}) => {
  const page = await pageAs(freshPage, 'scheduler1', 1366)
  await page.goto(rosterUrl)
  const button = page.getByTestId('stat-errors')
  await expect(button).toBeVisible()
  const box = await button.boundingBox()
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(24)
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(24)

  const panel = page.getByTestId('pairing-panel')
  await expect(panel.getByTestId('slot-row').first()).toBeVisible()
  const tiny = await panel.evaluate((root) => {
    const found: string[] = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement
      const text = walker.currentNode.textContent?.trim()
      if (!el || !text || el.getClientRects().length === 0) continue
      if (parseFloat(getComputedStyle(el).fontSize) < 12) found.push(text)
    }
    return found
  })
  expect(tiny).toEqual([])
})

// v1.1.2 (ADR 0002 butir 67): filter Select di halaman daftar punya label terlihat, dan kontrol
// dalam satu baris filter Log audit tetap rata bawah.
test('list filters have visible labels and the audit filter row lines up', async ({
  freshPage,
}) => {
  const page = await pageAs(freshPage, 'scheduler1', 1366)
  const api = await apiAs('scheduler1')
  const period = await periodByName(api, '2027-01')
  await api.dispose()
  const pages: [string, string[]][] = [
    ['/audit', ['Periode', 'Aksi', 'Urutan']],
    ['/crew', ['Status', 'Kelompok', 'Posisi']],
    [`/periods/${period.id}/violations`, ['Tingkat', 'Kode', 'Kru']],
  ]
  for (const [path, labels] of pages) {
    await page.goto(path)
    for (const name of labels) {
      await expect(
        page.getByRole('combobox', { name, exact: true }),
        `${path} ${name}`,
      ).toBeVisible()
      await expect(page.locator('label', { hasText: new RegExp(`^${name}$`) })).toBeVisible()
    }
  }

  // Baris filter boleh melipat (flex-wrap) bila font lebih lebar, misalnya di runner Linux; yang
  // dijaga adalah kontrol dalam satu baris tetap rata bawah.
  await page.goto('/audit')
  await expect(page.getByLabel('Pelaku', { exact: true })).toBeVisible()
  const boxes = await page
    .locator('.list-filters .p-select, .list-filters input')
    .evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect()
        return { top: r.top, bottom: r.bottom }
      }),
    )
  expect(boxes.length).toBeGreaterThanOrEqual(6)
  const rows: { top: number; bottom: number }[][] = []
  for (const box of [...boxes].sort((a, b) => a.top - b.top)) {
    const row = rows.find((r) =>
      r.some((other) => box.top < other.bottom && other.top < box.bottom),
    )
    if (row) row.push(box)
    else rows.push([box])
  }
  for (const row of rows) {
    const bottoms = row.map((b) => b.bottom)
    expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThanOrEqual(2)
  }

  const admin = await freshPage({ viewport: { width: 1366, height: 800 } })
  await signInAdmin(admin)
  await admin.goto('/users')
  for (const name of ['Peran', 'Status']) {
    await expect(admin.getByRole('combobox', { name, exact: true })).toBeVisible()
  }
})

test('the wide-screen hint shows between 768 and 1279 px for schedulers only', async ({
  freshPage,
}) => {
  const tablet = await pageAs(freshPage, 'scheduler1', 1024)
  await tablet.goto('/roster')
  const hint = tablet.getByText('Layar ini paling nyaman di lebar 1280 px ke atas.')
  await expect(hint).toBeVisible()

  const desktop = await pageAs(freshPage, 'scheduler1', 1366)
  await desktop.goto('/roster')
  await expect(desktop.locator('main h1').first()).toBeVisible()
  await expect(desktop.getByText('Layar ini paling nyaman di lebar 1280 px ke atas.')).toBeHidden()

  const crew = await pageAs(freshPage, 'ad-1003', 1024)
  await crew.goto('/me')
  await expect(crew.locator('main h1').first()).toBeVisible()
  await expect(crew.getByText('Layar ini paling nyaman di lebar 1280 px ke atas.')).toHaveCount(0)
})

/** Ukuran huruf terhitung elemen (default: body). */
function fontSize(page: Page, selector = 'body'): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).fontSize)
}

// v1.2.0 (ADR 0002 butir 68 dan 69): teks dasar 16 px untuk kru, termasuk di dialog yang dirender
// ke body; scheduler tetap 14 px. Pemilih tanggal: Escape menutup kalender saja, dan hari yang
// dipilih dari kalender tampil dd/mm/yyyy.
test('crew text is 16 px and the date picker keeps the dialog open on Escape', async ({
  freshPage,
}) => {
  const crew = await pageAs(freshPage, 'ad-1003', 375)
  await crew.goto('/me/leave')
  await expect(crew.getByRole('heading', { level: 1, name: 'Cuti saya' })).toBeVisible()
  expect(await fontSize(crew)).toBe('16px')

  await crew.getByRole('button', { name: 'Ajukan cuti' }).click()
  const dialog = crew.getByRole('dialog', { name: 'Ajukan cuti' })
  await expect(dialog).toBeVisible()
  expect(await fontSize(crew, '[role="dialog"] .p-dialog-content')).toBe('16px')
  expect(await fontSize(crew, '[role="dialog"] small.help')).toBe('14px')

  const start = dialog.getByLabel('Tanggal mulai')
  await start.click()
  const calendar = crew.locator('.p-datepicker-panel')
  await expect(calendar).toBeVisible()
  await expect(calendar.locator('thead th').first()).toHaveText('Sn')
  await start.press('Escape')
  await expect(calendar).toHaveCount(0)
  await expect(dialog).toBeVisible()

  await start.click()
  await calendar
    .locator('td:not([data-p-other-month="true"]) [data-pc-section="day"]')
    .filter({ hasText: /^15$/ })
    .click()
  await expect(calendar).toHaveCount(0)
  await expect(start).toHaveValue(/^15\/\d{2}\/\d{4}$/)
  await expect(dialog).toBeVisible()

  const scheduler = await pageAs(freshPage, 'scheduler1', 1366)
  await scheduler.goto('/periods')
  await expect(scheduler.locator('main h1').first()).toBeVisible()
  expect(await fontSize(scheduler)).toBe('14px')
})
