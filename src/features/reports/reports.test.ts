import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@/test/app'
import { signedInApp, until } from '@/test/dom'
import { makePeriod, page } from '@/test/factories'
import { bodyText } from '@/test/forms'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import WorkloadView from './views/WorkloadView.vue'

const REPORT = {
  periodId: 'jan',
  periodName: '2027-01',
  crew: [
    {
      crewMemberId: 'c1',
      employeeNo: 'AD-1001',
      fullName: 'Kru 1',
      position: 'CAPTAIN',
      flightMinutes: 600,
      fdpMinutes: 900,
      dutyDays: 3,
      layoverNights: 1,
      daysOff: 20,
    },
    {
      crewMemberId: 'c2',
      employeeNo: 'AD-1002',
      fullName: 'Kru 2',
      position: 'CAPTAIN',
      flightMinutes: 1200,
      fdpMinutes: 1500,
      dutyDays: 5,
      layoverNights: 2,
      daysOff: 18,
    },
    {
      crewMemberId: 'c3',
      employeeNo: 'AD-1003',
      fullName: 'Kru 3',
      position: 'PURSER',
      flightMinutes: 900,
      fdpMinutes: 1100,
      dutyDays: 4,
      layoverNights: 0,
      daysOff: 19,
    },
  ],
  positions: [
    { position: 'PURSER', crewCount: 1, mean: 900, stdDev: 0, min: 900, max: 900 },
    { position: 'CAPTAIN', crewCount: 2, mean: 900, stdDev: 300, min: 600, max: 1200 },
  ],
}

async function mountReport(path: string) {
  const asked: (string | null)[] = []
  server.use(
    http.get(`${API}/api/v1/roster-periods`, () =>
      HttpResponse.json(
        page([
          makePeriod({ id: 'feb', name: '2027-02', startDate: '2027-02-01', status: 'DRAFT' }),
          makePeriod({ id: 'jan', name: '2027-01', startDate: '2027-01-01', status: 'PUBLISHED' }),
        ]),
      ),
    ),
    http.get(`${API}/api/v1/reports/workload`, ({ request }) => {
      asked.push(new URL(request.url).searchParams.get('periodId'))
      return HttpResponse.json(REPORT)
    }),
  )
  const app = await signedInApp('SCHEDULER')
  await app.router.push(path)
  const wrapper = mountWithApp(WorkloadView, app, {
    global: { stubs: { Chart: { template: '<canvas data-testid="chart-stub" />' } } },
  })
  return { app, wrapper, asked }
}

describe('WorkloadView', () => {
  it('opens the latest published period and shows the client-side spread', async () => {
    const { app, asked } = await mountReport('/reports/workload')
    await until(() => document.body.querySelector('[data-testid="workload-summary"]'))
    expect(asked).toEqual(['jan'])
    expect(app.router.currentRoute.value.query.period).toBe('jan')
    const summary = document.body.querySelector('[data-testid="workload-summary"]')?.textContent
    expect(summary).toContain('15 j')
    expect(summary).toContain('4 j 5 m')
    expect(summary).toContain('dihitung di klien')
    expect(
      document.body
        .querySelector('[data-testid="workload-chart"] [role="img"]')
        ?.getAttribute('aria-label'),
    ).toContain('Tertinggi Kru 2 (AD-1002) dengan 20 jam')
  })

  it('filters crew and position summaries by position from the URL', async () => {
    await mountReport('/reports/workload?period=jan&position=PURSER')
    await until(() => bodyText().includes('Kru 3'))
    expect(bodyText()).not.toContain('Kru 1')
    const positions = document.body.querySelector('table[aria-label="Jam terbang per posisi"]')
    expect(positions?.textContent).toContain('Purser')
    expect(positions?.textContent).not.toContain('Kapten')
  })
})
