import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@/test/app'
import { bodyButton, clickBody, dialogByTitle, signedInApp, until } from '@/test/dom'
import {
  makeAssignment,
  makeCrew,
  makeMe,
  makePeriod,
  makeSummary,
  makeViolation,
  page,
  PAIRING_ID,
  PERIOD_ID,
  uuid,
} from '@/test/factories'
import { eachDayWib, lastDayTouchedWib, toWibDate } from '@/shared/util/time'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { buildBoardMatrix } from '../model/buildBoardMatrix'
import type { PairingRow } from '../model/pairingRows'
import CollaboratorBanner from './CollaboratorBanner.vue'
import CrewBoard from './CrewBoard.vue'
import PairingList from './PairingList.vue'
import PeriodHeader from './PeriodHeader.vue'

afterEach(() => {
  vi.useRealTimers()
})

describe('PeriodHeader', () => {
  it('shows the summary numbers and publishes with the period version', async () => {
    let ifMatch: string | null = null
    server.use(
      http.post(`${API}/api/v1/roster-periods/${PERIOD_ID}/publish`, ({ request }) => {
        ifMatch = request.headers.get('If-Match')
        return HttpResponse.json(makePeriod({ status: 'PUBLISHED', version: 4 }))
      }),
    )
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(PeriodHeader, app, {
      props: { period: makePeriod(), summary: makeSummary() },
    })
    expect(wrapper.find('[data-testid="stat-pairings"]').text()).toBe('2')
    expect(wrapper.find('[data-testid="stat-slots"]').text()).toBe('3 dari 4')
    expect(wrapper.find('[data-testid="stat-errors"]').text()).toBe('1')

    await clickBody('Terbitkan')
    await until(() => dialogByTitle('Terbitkan Januari 2027?'))
    expect(dialogByTitle('Terbitkan Januari 2027?')?.textContent).toContain(
      'Saat ini: 1 galat, 2 peringatan, 1 kursi kosong.',
    )
    const confirm = [
      ...(dialogByTitle('Terbitkan Januari 2027?')?.querySelectorAll('button') ?? []),
    ].find((b) => b.textContent?.trim() === 'Terbitkan')
    confirm?.click()
    await until(() => ifMatch !== null)
    expect(ifMatch).toBe('"3"')
  })

  it('shows PERIOD_HAS_ERRORS violations as the server sent them', async () => {
    server.use(
      http.post(`${API}/api/v1/roster-periods/${PERIOD_ID}/publish`, () =>
        errorResponse('PERIOD_HAS_ERRORS', 409, {
          violations: [
            makeViolation({
              code: 'COMPLEMENT_INCOMPLETE',
              severity: 'ERROR',
              crew: undefined,
              message: 'Pairing P2701-014 baru terisi 0 dari 1 untuk posisi kapten (R14).',
            }),
          ],
        }),
      ),
    )
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(PeriodHeader, app, {
      props: { period: makePeriod(), summary: makeSummary() },
    })
    await clickBody('Terbitkan')
    const confirm = [
      ...(dialogByTitle('Terbitkan Januari 2027?')?.querySelectorAll('button') ?? []),
    ].find((b) => b.textContent?.trim() === 'Terbitkan')
    confirm?.click()
    await until(() => document.body.querySelector('[data-testid="publish-blocked"]'))
    const blocked = document.body.querySelector('[data-testid="publish-blocked"]')
    expect(blocked?.textContent).toContain(
      'Pairing P2701-014 baru terisi 0 dari 1 untuk posisi kapten (R14).',
    )
    expect(blocked?.textContent).toContain('COMPLEMENT_INCOMPLETE')
    await clickBody('Lihat di roster')
    expect(wrapper.emitted('showViolations')).toHaveLength(1)
  })

  it('offers reopen only to an admin and archive on published periods', async () => {
    const scheduler = await signedInApp('SCHEDULER')
    mountWithApp(PeriodHeader, scheduler, {
      props: { period: makePeriod({ status: 'PUBLISHED' }), summary: makeSummary() },
    })
    await flushPromises()
    expect(bodyButton('Terbitkan')).toBeUndefined()
    expect(bodyButton('Buka kembali')).toBeUndefined()
    expect(bodyButton('Arsipkan')).toBeDefined()
    expect(bodyButton('Auto-suggest')).toBeUndefined()
  })

  it('reopens with a reason as admin', async () => {
    let body: unknown = null
    server.use(
      http.post(`${API}/api/v1/roster-periods/${PERIOD_ID}/reopen`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(makePeriod())
      }),
    )
    const admin = await signedInApp('ADMIN')
    mountWithApp(PeriodHeader, admin, {
      props: { period: makePeriod({ status: 'PUBLISHED' }), summary: makeSummary() },
    })
    await clickBody('Buka kembali')
    const textarea = document.body.querySelector('textarea')
    if (!textarea) throw new Error('textarea tidak ada')
    textarea.value = 'Koreksi kru sakit'
    textarea.dispatchEvent(new Event('input'))
    const dialog = dialogByTitle('Buka kembali Januari 2027?')
    const confirm = [...(dialog?.querySelectorAll('button') ?? [])].find(
      (b) => b.textContent?.trim() === 'Buka kembali',
    )
    confirm?.click()
    await until(() => body !== null)
    expect(body).toEqual({ reason: 'Koreksi kru sakit' })
  })
})

function row(n: number, overrides: Partial<PairingRow> = {}): PairingRow {
  return {
    id: uuid(n),
    code: `P2701-00${n}`,
    spanStart: `2027-01-0${n}T00:00:00Z`,
    route: 'CGK-SUB-CGK',
    aircraftType: 'A320',
    aircraftTypeId: uuid(701),
    base: 'CGK',
    baseAirportId: uuid(801),
    filled: 6,
    required: 6,
    unfilled: false,
    errors: 0,
    warnings: 0,
    ...overrides,
  }
}

describe('PairingList', () => {
  it('shows slots and violation counts and selects a pairing', async () => {
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(PairingList, app, {
      props: { rows: [row(1), row(2, { filled: 2, unfilled: true, errors: 1, warnings: 2 })] },
    })
    await flushPromises()
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[0]?.text()).toContain('6/6')
    expect(rows[1]?.text()).toContain('2/6')
    expect(rows[1]?.text()).toContain('1 galat')
    await rows[1]?.find('button').trigger('click')
    expect(wrapper.emitted('select')?.[0]).toEqual([uuid(2)])
  })

  it('sends the unfilled filter up and filters problems on the client', async () => {
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(PairingList, app, {
      // Tanpa v-model dari induk, defineModel memegang nilainya sendiri.
      props: { rows: [row(1), row(2, { warnings: 1 })] },
    })
    await wrapper.find('#filter-unfilled').setValue(true)
    expect(wrapper.emitted('update:unfilledOnly')?.[0]).toEqual([true])
    await wrapper.find('#filter-problems').setValue(true)
    await flushPromises()
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.find('tbody tr').text()).toContain('P2701-002')
  })

  it('labels every filter with visible text and sends the dates up', async () => {
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(PairingList, app, { props: { rows: [row(1)] } })
    await flushPromises()
    const labels = new Map(
      wrapper.findAll('.filters label').map((l) => [l.text(), l.attributes('for')]),
    )
    for (const text of ['Tipe pesawat', 'Base', 'Dari tanggal', 'Sampai tanggal']) {
      const id = labels.get(text)
      expect(id, text).toBeTruthy()
      expect(wrapper.find(`#${id}`).exists(), text).toBe(true)
    }
    await wrapper.find(`#${labels.get('Dari tanggal')}`).setValue('2027-01-05')
    await wrapper.find(`#${labels.get('Sampai tanggal')}`).setValue('2027-01-09')
    const filters = wrapper.emitted('update:filter') ?? []
    expect(filters.at(-2)?.[0]).toMatchObject({ fromDate: '2027-01-05' })
    expect(filters.at(-1)?.[0]).toMatchObject({ toDate: '2027-01-09' })
  })
})

describe('CrewBoard', () => {
  const days = eachDayWib('2027-01-01', '2027-01-07')
  const groups = buildBoardMatrix({
    days,
    crew: [
      makeCrew(3, { position: 'FLIGHT_ATTENDANT', fullName: 'Citra' }),
      makeCrew(1, { position: 'CAPTAIN', fullName: 'Andi' }),
      makeCrew(2, { position: 'CAPTAIN', fullName: 'Budi' }),
    ],
    assignments: [
      makeAssignment(1, {
        crewMemberId: uuid(1),
        spanStart: '2027-01-02T00:00:00Z',
        spanEnd: '2027-01-02T08:00:00Z',
      }),
    ],
    pairingCodes: new Map([[PAIRING_ID, 'P2701-014']]),
    absences: new Map(),
    violations: [makeViolation({ crew: { id: uuid(1) }, assignmentIds: [uuid(5001)] })],
    touchedDays: (start, end) => ({ first: toWibDate(start), last: lastDayTouchedWib(end) }),
  })

  it('renders groups in position order and opens a pairing from a cell', async () => {
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(CrewBoard, app, { props: { groups, days } })
    await flushPromises()
    const headers = wrapper.findAll('th[scope="rowgroup"]').map((th) => th.text())
    expect(headers[0]).toContain('Kapten')
    expect(headers[1]).toContain('Pramugari/a')
    const cell = wrapper.find(`[data-testid="board-cell-${PAIRING_ID}"]`)
    expect(cell.attributes('aria-label')).toContain('P2701-014')
    await cell.trigger('click')
    expect(wrapper.emitted('selectPairing')?.[0]).toEqual([PAIRING_ID])
  })

  it('filters to crew with violations', async () => {
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(CrewBoard, app, { props: { groups, days } })
    expect(wrapper.findAll('th[scope="row"]')).toHaveLength(3)
    await wrapper.find('#board-violations-only').setValue(true)
    await flushPromises()
    const names = wrapper.findAll('th[scope="row"]').map((th) => th.text())
    expect(names).toHaveLength(1)
    expect(names[0]).toContain('Andi')
  })
})

describe('CollaboratorBanner', () => {
  it('appears only for changes made by someone else', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const me = makeMe().id
    let actor = me
    server.use(
      http.get(`${API}/api/v1/audit-events`, ({ request }) => {
        expect(new URL(request.url).searchParams.get('size')).toBe('20')
        return HttpResponse.json(
          page([{ id: uuid(90), actorUserId: actor, occurredAt: '2099-01-01T00:00:00Z' }]),
        )
      }),
    )
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(CollaboratorBanner, app, { props: { periodId: PERIOD_ID } })
    vi.advanceTimersByTime(30_000)
    await flushPromises()
    expect(wrapper.find('[data-testid="collaborator-banner"]').exists()).toBe(false)

    actor = uuid(77)
    vi.advanceTimersByTime(30_000)
    await until(() => wrapper.find('[data-testid="collaborator-banner"]').exists())
    await wrapper.find('[data-testid="collaborator-banner"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="collaborator-banner"]').exists()).toBe(false)
  })
})
