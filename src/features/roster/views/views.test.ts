import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { RouterView } from 'vue-router'
import type { PairingResponse } from '@/api/types'
import { mountWithApp } from '@/test/app'
import { signedInApp, until } from '@/test/dom'
import {
  makeAssignment,
  makeCrew,
  makePairingDetail,
  makePeriod,
  makeSummary,
  makeViolation,
  page,
  PAIRING_ID,
  PERIOD_ID,
  uuid,
} from '@/test/factories'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'

const Root = defineComponent({ render: () => h(RouterView) })

const pairing: PairingResponse = {
  id: PAIRING_ID,
  code: 'P2701-014',
  periodId: PERIOD_ID,
  spanStart: '2027-01-05T00:00:00Z',
  spanEnd: '2027-01-05T08:00:00Z',
  aircraftTypeId: uuid(7001),
  baseAirportId: uuid(8001),
  filledSlots: 1,
  requiredSlots: 2,
  legs: [{ legNo: 1, dutyNo: 1, flightId: uuid(6001) }],
}

/** Data satu periode kecil untuk layar roster. Mengembalikan query yang diterima API. */
function rosterData() {
  const seen: Record<string, URLSearchParams[]> = {}
  const track = (name: string, request: Request) => {
    seen[name] = [...(seen[name] ?? []), new URL(request.url).searchParams]
  }
  server.use(
    http.get(`${API}/api/v1/roster-periods/${PERIOD_ID}`, () => HttpResponse.json(makePeriod())),
    http.get(`${API}/api/v1/roster-periods/${PERIOD_ID}/summary`, () =>
      HttpResponse.json(makeSummary({ pairings: 1, slots: { filled: 1, required: 2 } })),
    ),
    http.get(`${API}/api/v1/roster-periods/${PERIOD_ID}/violations`, ({ request }) => {
      track('violations', request)
      return HttpResponse.json({
        errors: 1,
        warnings: 0,
        violations: [
          makeViolation({
            assignmentIds: [uuid(5001)],
            crew: { id: uuid(1), employeeNo: 'AD-1001', fullName: 'Kru 1' },
          }),
        ],
      })
    }),
    http.get(`${API}/api/v1/pairings`, ({ request }) => {
      track('pairings', request)
      return HttpResponse.json(page([pairing]))
    }),
    http.get(`${API}/api/v1/pairings/${PAIRING_ID}`, () => HttpResponse.json(makePairingDetail())),
    http.get(`${API}/api/v1/flights`, () =>
      HttpResponse.json(
        page([{ id: uuid(6001), originId: uuid(8001), destinationId: uuid(8002) }]),
      ),
    ),
    http.get(`${API}/api/v1/airports`, () =>
      HttpResponse.json(
        page([
          { id: uuid(8001), iataCode: 'CGK' },
          { id: uuid(8002), iataCode: 'SUB' },
        ]),
      ),
    ),
    http.get(`${API}/api/v1/aircraft-types`, () =>
      HttpResponse.json(page([{ id: uuid(7001), code: 'A320' }])),
    ),
    http.get(`${API}/api/v1/assignments`, () =>
      HttpResponse.json(page([makeAssignment(1, { crewMemberId: uuid(1) })])),
    ),
    http.get(`${API}/api/v1/crew-members`, () => HttpResponse.json(page([makeCrew(1)]))),
    http.get(`${API}/api/v1/crew-members/:id/absences`, () => HttpResponse.json([])),
    http.get(`${API}/api/v1/audit-events`, () => HttpResponse.json(page([]))),
  )
  return seen
}

describe('RosterView', () => {
  it('shows the header, the pairing list with the route, and opens the panel from the URL', async () => {
    rosterData()
    const app = await signedInApp('SCHEDULER')
    await app.router.push(`/periods/${PERIOD_ID}/roster`)
    const wrapper = mountWithApp(Root, app)
    await until(() => wrapper.text().includes('CGK-SUB'))
    expect(wrapper.find('h1').text()).toBe('Januari 2027')
    expect(wrapper.find('[data-testid="stat-slots"]').text()).toBe('1 dari 2')
    const listRow = wrapper.find('tbody tr')
    expect(listRow.text()).toContain('P2701-014')
    expect(listRow.text()).toContain('1/2')
    expect(listRow.text()).toContain('1 galat')

    await listRow.find('button').trigger('click')
    await until(() => app.router.currentRoute.value.query.pairing === PAIRING_ID)
    await until(() => wrapper.find('[data-testid="pairing-panel"]').text().includes('AD-1001'))
  })

  it('sends the unfilled filter to the API', async () => {
    const seen = rosterData()
    const app = await signedInApp('SCHEDULER')
    await app.router.push(`/periods/${PERIOD_ID}/roster`)
    const wrapper = mountWithApp(Root, app)
    await until(() => wrapper.find('#filter-unfilled').exists())
    await wrapper.find('#filter-unfilled').setValue(true)
    await until(() => seen.pairings?.some((q) => q.get('unfilled') === 'true'))
  })

  it('downloads the roster of the period as a CSV file named after its dates', async () => {
    rosterData()
    let asked: string | null = null
    server.use(
      http.get(`${API}/api/v1/reports/roster.csv`, ({ request }) => {
        asked = new URL(request.url).searchParams.get('periodId')
        return new HttpResponse('Kode pairing\r\n', { headers: { 'Content-Type': 'text/csv' } })
      }),
    )
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:csv'), revokeObjectURL: vi.fn() })
    const names: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download)
    })
    try {
      const app = await signedInApp('SCHEDULER')
      await app.router.push(`/periods/${PERIOD_ID}/roster`)
      const wrapper = mountWithApp(Root, app)
      await until(() => wrapper.findAll('button').some((b) => b.text() === 'Unduh CSV'))
      const button = wrapper.findAll('button').find((b) => b.text() === 'Unduh CSV')
      await button?.trigger('click')
      await until(() => names.length > 0)
      expect(names).toEqual(['roster-2027-01-01-2027-01-31.csv'])
      expect(asked).toBe(PERIOD_ID)
    } finally {
      click.mockRestore()
    }
  })

  it('switches to the board and marks the cell of a violating assignment', async () => {
    rosterData()
    const app = await signedInApp('SCHEDULER')
    await app.router.push(`/periods/${PERIOD_ID}/roster?view=board`)
    const wrapper = mountWithApp(Root, app)
    await until(() => wrapper.find(`[data-testid="board-cell-${PAIRING_ID}"]`).exists())
    const cell = wrapper.find(`[data-testid="board-cell-${PAIRING_ID}"]`)
    expect(cell.attributes('aria-label')).toContain('P2701-014')
    expect(cell.attributes('aria-label')).toContain('galat')
    await cell.trigger('click')
    await until(() => app.router.currentRoute.value.query.pairing === PAIRING_ID)
  })
})

describe('PeriodViolationsView', () => {
  it('reads its filters from the URL and sends them to the API', async () => {
    const seen = rosterData()
    const app = await signedInApp('SCHEDULER')
    await app.router.push(
      `/periods/${PERIOD_ID}/violations?severity=ERROR&code=FLIGHT_TIME_7D_EXCEEDED`,
    )
    const wrapper = mountWithApp(Root, app)
    await until(() => wrapper.find('[data-testid="violation-item"]').exists())
    expect(
      seen.violations?.some(
        (q) => q.get('severity') === 'ERROR' && q.get('code') === 'FLIGHT_TIME_7D_EXCEEDED',
      ),
    ).toBe(true)
    expect(wrapper.find('[data-testid="violation-item"]').text()).toContain(
      'Jam terbang 7 hari 31,5 jam melewati batas 30 jam.',
    )
  })

  it('drops an invalid severity from the URL silently', async () => {
    const seen = rosterData()
    const app = await signedInApp('SCHEDULER')
    await app.router.push(`/periods/${PERIOD_ID}/violations?severity=LOUD`)
    mountWithApp(Root, app)
    await until(() => (seen.violations?.length ?? 0) > 0)
    await flushPromises()
    expect(seen.violations?.every((q) => !q.has('severity'))).toBe(true)
  })
})
