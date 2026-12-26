import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LimitsResponse, ScheduleResponse } from '@/api/types'
import { mountWithApp } from '@/test/app'
import { signedInApp, until } from '@/test/dom'
import { makePeriod, page, uuid } from '@/test/factories'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import LimitCards from './components/LimitCards.vue'
import MyScheduleView from './views/MyScheduleView.vue'
import { expectDefined } from '@/test/expectDefined'

const CREW_ID = uuid(77)
const feb = makePeriod({
  name: 'Februari 2027',
  startDate: '2027-02-01',
  endDate: '2027-02-28',
  status: 'PUBLISHED',
})

const limits: LimitsResponse = {
  applicable: true,
  asOf: '2027-02-28',
  crewMemberId: CREW_ID,
  limits: ['7 hari', 'bulan Februari 2027', 'tahun 2027'].map((label, i) => ({
    code: ['FLIGHT_TIME_7D', 'FLIGHT_TIME_MONTH', 'FLIGHT_TIME_YEAR'][i],
    label: `Jam terbang ${label}`,
    usedMinutes: 180,
    limitMinutes: 1800,
    remainingMinutes: 1620,
    windowStart: '2027-02-21T17:00:00Z',
    windowEnd: '2027-02-28T17:00:00Z',
  })),
}

const scheduleFeb: ScheduleResponse = {
  crewMemberId: CREW_ID,
  from: '2027-02-01',
  to: '2027-02-28',
  items: [
    {
      pairingId: uuid(10),
      pairingCode: 'P2702-001',
      periodId: feb.id,
      position: 'CAPTAIN',
      crewmates: [
        { position: 'FIRST_OFFICER', employeeNo: 'AD-1101', fullName: 'Rani Siregar' },
        { position: 'PURSER', employeeNo: 'AD-1201', fullName: 'Dimas Lubis' },
      ],
      duties: [
        {
          dutyNo: 1,
          report: '2027-02-10T01:00:00Z',
          release: '2027-02-10T05:00:00Z',
          fdpMinutes: 240,
          flightMinutes: 180,
          legs: [
            {
              flightNo: 'AD901',
              origin: 'CGK',
              destination: 'SUB',
              departure: '2027-02-10T01:30:00Z',
              arrival: '2027-02-10T03:00:00Z',
            },
            {
              flightNo: 'AD902',
              origin: 'SUB',
              destination: 'CGK',
              departure: '2027-02-10T03:30:00Z',
              arrival: '2027-02-10T05:00:00Z',
            },
          ],
        },
      ],
    },
  ],
  absences: [{ type: 'ANNUAL_LEAVE', startDate: '2027-02-20', endDate: '2027-02-21' }],
}

interface Seen {
  schedule: URLSearchParams[]
  limits: URLSearchParams[]
}

function serve(
  options: { periods?: unknown[]; schedule?: ScheduleResponse; limits?: LimitsResponse } = {},
): Seen {
  const seen: Seen = { schedule: [], limits: [] }
  server.use(
    http.get(`${API}/api/v1/roster-periods`, () =>
      HttpResponse.json(page(options.periods ?? [feb])),
    ),
    http.get(`${API}/api/v1/me/schedule`, ({ request }) => {
      seen.schedule.push(new URL(request.url).searchParams)
      return HttpResponse.json(options.schedule ?? scheduleFeb)
    }),
    http.get(`${API}/api/v1/me/limits`, ({ request }) => {
      seen.limits.push(new URL(request.url).searchParams)
      return HttpResponse.json(options.limits ?? limits)
    }),
  )
  return seen
}

async function renderMe(
  path = '/me',
  me: { crewMemberId: string | null } = { crewMemberId: CREW_ID },
) {
  const app = await signedInApp('CREW', me)
  await app.router.push(path)
  const wrapper = mountWithApp(MyScheduleView, app)
  return { app, wrapper }
}

afterEach(() => vi.useRealTimers())

describe('MyScheduleView', () => {
  it('starts at the latest published month and shows the limits as of its end', async () => {
    const seen = serve()
    const { app, wrapper } = await renderMe()
    await until(() => wrapper.text().includes('P2702-001'))
    expect(wrapper.find('h2').text()).toMatch(/februari 2027/i)
    expect(seen.schedule[0]?.get('from')).toBe('2027-02-01')
    expect(seen.schedule[0]?.get('to')).toBe('2027-02-28')
    // Hari ini (Desember 2026) di luar bulan terlihat: asOf = akhir bulan.
    expect(seen.limits.at(-1)?.get('asOf')).toBe('2027-02-28')
    expect(wrapper.text()).toContain('Batas jam terbang per 28 Feb 2027')

    const cards = wrapper.findAll('[data-testid="limit-card"]')
    expect(cards.map((c) => c.find('h3').text())).toEqual([
      'Jam terbang 7 hari',
      'Jam terbang bulan Februari 2027',
      'Jam terbang tahun 2027',
    ])
    expect(cards[0]?.text()).toContain('3 j')
    expect(cards[0]?.text()).toContain('27 j')
    // Jendela WIB: 22 Feb sampai 28 Feb (windowEnd eksklusif).
    expect(cards[0]?.text()).toContain('22 Feb 2027')
    expect(cards[0]?.text()).toContain('28 Feb 2027')

    // Bulan berikutnya ditulis ke URL.
    await wrapper.find('button[aria-label="Bulan berikutnya"]').trigger('click')
    await until(() => app.router.currentRoute.value.query.month === '2027-03')
  })

  it('shows the same duty in the agenda and in the calendar', async () => {
    serve()
    const { app, wrapper } = await renderMe('/me?month=2027-02')
    await until(() => wrapper.find('[data-testid="duty-card"]').exists())
    const card = wrapper.find('[data-testid="duty-card"]')
    expect(card.text()).toContain('CGK → SUB → CGK')
    expect(card.text()).toContain('Kapten')
    expect(card.text()).toContain('08:00')
    // Rekan sepenerbangan (kontrak v1.3.0, ADR 0002 butir 86): posisi, nama, nomor.
    const mates = card.find('ul[aria-label="Rekan bertugas"]')
    expect(mates.findAll('li').map((li) => li.text().replace(/\s+/g, ' ').trim())).toEqual([
      'Kopilot · Rani Siregar · AD-1101',
      'Purser · Dimas Lubis · AD-1201',
    ])
    expect(wrapper.find('[data-testid="absence-card"]').text()).toContain('Cuti tahunan')

    const tabs = wrapper.findAll('[role="tab"]')
    await expectDefined(tabs[1]).trigger('click')
    await until(() => wrapper.find('[data-testid="calendar-cell-2027-02-10"]').exists())
    const cell = wrapper.find('[data-testid="calendar-cell-2027-02-10"]')
    // Sel memakai kode pendek seperti Papan kru (ADR 0002 butir 70); kode lengkap tetap di label
    // aksesibel dan petunjuk kursor.
    expect(cell.find('.code').text()).toBe('001')
    expect(cell.text()).not.toContain('P2702-001')
    expect(cell.attributes('aria-label')).toContain('P2702-001')
    expect(cell.find('.code').attributes('title')).toBe('P2702-001')
    expect(wrapper.find('[data-testid="calendar-cell-2027-02-21"]').text()).toContain('CT')

    // Memilih hari menjadi asOf kartu batas jam dan membuka rincian.
    await cell.trigger('click')
    await until(() => app.router.currentRoute.value.query.date === '2027-02-10')
    await until(() => document.body.querySelector('[data-testid="day-sheet"]'))
    expect(document.body.querySelector('[data-testid="day-sheet"]')?.textContent).toContain('AD901')
    await until(() => wrapper.text().includes('Batas jam terbang per 10 Feb 2027'))
  })

  it('shows a note instead of cards for cabin crew', async () => {
    serve({ limits: { applicable: false, asOf: '2027-02-28', crewMemberId: CREW_ID, limits: [] } })
    const { wrapper } = await renderMe('/me?month=2027-02')
    await until(() => wrapper.find('[data-testid="cabin-note"]').exists())
    expect(wrapper.findAll('[data-testid="limit-card"]')).toHaveLength(0)
  })

  it('says when nothing is published yet', async () => {
    serve({ periods: [makePeriod({ status: 'DRAFT' })] })
    const { wrapper } = await renderMe()
    await until(() => wrapper.text().includes('Belum ada jadwal terbit'))
  })

  it('says when the account is not linked to a crew member', async () => {
    serve()
    const { wrapper } = await renderMe('/me', { crewMemberId: null })
    await until(() => wrapper.text().includes('Akun ini belum terhubung ke data kru'))

    server.use(http.get(`${API}/api/v1/me/schedule`, () => errorResponse('NOT_FOUND', 404)))
    const linked = await renderMe('/me?month=2027-02')
    await until(() => linked.wrapper.text().includes('Akun ini belum terhubung ke data kru'))
  })

  it('downloads the month as an iCal file', async () => {
    serve()
    server.use(
      http.get(
        `${API}/api/v1/me/schedule.ics`,
        () => new HttpResponse('BEGIN:VCALENDAR', { headers: { 'Content-Type': 'text/calendar' } }),
      ),
    )
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:ics'), revokeObjectURL: vi.fn() })
    const names: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download)
    })
    try {
      const { wrapper } = await renderMe('/me?month=2027-02')
      await until(() => wrapper.text().includes('Unduh kalender (.ics)'))
      const button = wrapper.findAll('button').find((b) => b.text().includes('Unduh kalender'))
      await expectDefined(button).trigger('click')
      await until(() => names.length > 0)
      expect(names).toEqual(['jadwal-2027-02.ics'])
    } finally {
      click.mockRestore()
    }
  })
})

describe('LimitCards', () => {
  it('colours a limit at or above 90 percent as a warning', async () => {
    const app = await signedInApp('CREW')
    const near: LimitsResponse = {
      ...limits,
      limits: [{ ...expectDefined(limits.limits?.[0]), usedMinutes: 1650, remainingMinutes: 150 }],
    }
    const wrapper = mountWithApp(LimitCards, app, { props: { limits: near, asOf: '2027-02-28' } })
    await until(() => wrapper.find('[data-testid="limit-card"]').exists())
    expect(wrapper.html()).toMatch(/warn/)
  })
})

describe('MyScheduleView swap button (FM3)', () => {
  const withAssignment: ScheduleResponse = {
    ...scheduleFeb,
    items: (scheduleFeb.items ?? []).map((item) => ({ ...item, assignmentId: uuid(5001) })),
  }

  async function mountWith(swapEnabled: boolean, periodStatus: 'PUBLISHED' | 'ARCHIVED') {
    serve({ schedule: withAssignment, periods: [{ ...feb, status: periodStatus }] })
    const app = await signedInApp('CREW', { crewMemberId: CREW_ID })
    await app.router.push('/me?month=2027-02')
    const wrapper = mountWithApp(MyScheduleView, app, { props: { swapEnabled } })
    await until(() => wrapper.text().includes('P2702-001'))
    return wrapper
  }

  it('offers Tukar on future duties of a published period', async () => {
    server.use(
      http.get(`${API}/api/v1/me/swap-options`, () =>
        HttpResponse.json({ minNoticeOk: true, candidates: [] }),
      ),
    )
    const wrapper = await mountWith(true, 'PUBLISHED')
    const button = wrapper.find('button[aria-label="Tukar pairing P2702-001"]')
    expect(button.exists()).toBe(true)
    // Dialog tukar dimuat malas: belum ada di halaman sebelum Tukar ditekan.
    expect(document.body.textContent).not.toContain('Ajukan tukar jadwal')
    await button.trigger('click')
    await until(() => document.body.textContent?.includes('Ajukan tukar jadwal'))
  })

  it('hides Tukar when the feature is off or the period is archived', async () => {
    const off = await mountWith(false, 'PUBLISHED')
    expect(off.find('button[aria-label="Tukar pairing P2702-001"]').exists()).toBe(false)
    off.unmount()
    const archived = await mountWith(true, 'ARCHIVED')
    expect(archived.find('button[aria-label="Tukar pairing P2702-001"]').exists()).toBe(false)
  })
})
