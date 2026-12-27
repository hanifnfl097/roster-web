import { readFileSync } from 'node:fs'
import { apiAs, pairingByCode, periodByName, resetDemoData } from '../support/api'
import { serious } from '../support/a11y'
import { signIn } from '../support/auth'
import { expect, test } from '../support/fixtures'

// T2 (PRD frontend 19): roster periode seed, ringkasan, pelanggaran, Papan dan Daftar pairing.
let periodId = ''
let pairingId = ''

test.beforeAll(async () => {
  await resetDemoData()
  const api = await apiAs('scheduler1')
  periodId = (await periodByName(api, '2027-01')).id
  pairingId = (await pairingByCode(api, periodId, 'P2701-T1-1')).id
  await api.dispose()
})

test('the scheduler opens the seed period from /roster and sees its summary', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await expect(page).toHaveURL(new RegExp(`/periods/${periodId}/roster$`))
  await expect(page.getByRole('heading', { level: 1, name: '2027-01' })).toBeVisible()
  await expect(page.getByTestId('stat-pairings')).toHaveText('59')
  await expect(page.getByTestId('stat-slots')).toHaveText('146 dari 354')
  await expect(page.getByTestId('stat-errors')).toHaveText('0')
  await expect(page.getByRole('table', { name: 'Daftar pairing periode' })).toBeVisible()
})

test('switching views and clicking a board cell opens the pairing panel', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await page.goto(`/periods/${periodId}/roster`)
  await page.getByRole('button', { name: 'Papan kru', exact: true }).click()
  await expect(page).toHaveURL(/view=board/)
  const grid = page.getByRole('grid', { name: 'Papan kru' })
  await expect(grid).toBeVisible()
  await expect(grid.getByRole('rowheader').first()).toBeVisible()

  await page.getByTestId(`board-cell-${pairingId}`).first().click()
  await expect(page).toHaveURL(new RegExp(`pairing=${pairingId}`))
  await expect(
    page.getByTestId('pairing-panel').getByRole('heading', { name: 'P2701-T1-1' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Daftar pairing', exact: true }).click()
  await expect(page.getByRole('table', { name: 'Daftar pairing periode' })).toBeVisible()
})

test('violations open from the roster and on their own page', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await page.goto(`/periods/${periodId}/roster`)
  await page.getByRole('button', { name: /^Pelanggaran: 0 galat, \d+ peringatan$/ }).click()
  const drawer = page.getByRole('dialog', { name: 'Pelanggaran' })
  await expect(drawer.getByTestId('violation-item').first()).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('link', { name: 'Halaman pelanggaran' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pelanggaran periode' })).toBeVisible()
  await expect(page.getByTestId('violation-item').first()).toBeVisible()
})

test('the scheduler downloads the roster as CSV, one row per assignment', async ({ page }) => {
  const api = await apiAs('scheduler1')
  const {
    page: { totalElements },
  } = await api.get<{ page: { totalElements: number } }>(
    `/api/v1/assignments?periodId=${periodId}&size=1`,
  )
  await api.dispose()

  await signIn(page, 'scheduler1')
  await page.goto(`/periods/${periodId}/roster`)
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Unduh CSV' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('roster-2027-01-01-2027-01-31.csv')

  const text = readFileSync(await download.path(), 'utf8')
  expect(text.startsWith('\uFEFF')).toBe(true)
  const lines = text
    .slice(1)
    .split('\r\n')
    .filter((line) => line !== '')
  expect(lines[0]).toBe(
    'Kode pairing,Lapor,Bebas tugas,Rute,Tipe pesawat,Posisi,Nomor pegawai,Nama,Menit terbang',
  )
  expect(lines).toHaveLength(totalElements + 1)
  // T1 (seed): kapten AD-1003 lapor 06:00 WIB untuk P2701-T1-1.
  expect(
    lines.filter((line) => line.startsWith('P2701-T1-1,2027-01-04 06:00,2027-01-04 13:45,')),
  ).toEqual([expect.stringContaining(',Kapten,AD-1003,')])
})

test('periods and roster have no serious accessibility violations', async ({ page }) => {
  await signIn(page, 'scheduler1')
  await page.goto('/periods')
  await expect(page.getByRole('table', { name: 'Daftar periode roster' })).toBeVisible()
  expect(await serious(page)).toEqual([])
  await page.goto(`/periods/${periodId}/roster`)
  await expect(page.getByRole('table', { name: 'Daftar pairing periode' })).toBeVisible()
  expect(await serious(page)).toEqual([])
  await page.goto(`/periods/${periodId}/roster?view=board`)
  await expect(page.getByRole('grid', { name: 'Papan kru' })).toBeVisible()
  expect(await serious(page)).toEqual([])
})
