import { http, HttpResponse, type JsonBodyType } from 'msw'
import { describe, expect, it } from 'vitest'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { makeAssignment, makePeriod, page, PAIRING_ID, PERIOD_ID, uuid } from '@/test/factories'
import { AssignmentsApiImpl } from './assignments/AssignmentsApiImpl'
import { AuditApiImpl } from './audit/AuditApiImpl'
import { createApiClient } from './client'
import { CrewApiImpl } from './crew/CrewApiImpl'
import { ApiError } from './errors'
import { FlightsApiImpl } from './flights/FlightsApiImpl'
import { PairingsApiImpl } from './pairings/PairingsApiImpl'
import { PeriodsApiImpl } from './periods/PeriodsApiImpl'

const client = createApiClient({
  baseUrl: API,
  getAccessToken: () => 't',
  refreshSession: async () => false,
})
const periods = new PeriodsApiImpl(client)
const assignments = new AssignmentsApiImpl(client)
const pairings = new PairingsApiImpl(client)
const crew = new CrewApiImpl(client)
const flights = new FlightsApiImpl(client)
const audit = new AuditApiImpl(client)

interface Seen {
  method: string
  url: URL
  headers: Headers
  body: unknown
}

/** Merekam permintaan yang dikirim untuk satu metode dan jalur. */
function record(
  method: 'get' | 'post' | 'put' | 'delete',
  path: string,
  response: JsonBodyType,
  status = 200,
): Seen[] {
  const seen: Seen[] = []
  server.use(
    http[method](`${API}${path}`, async ({ request }) => {
      const text = request.method === 'GET' ? '' : await request.text()
      seen.push({
        method: request.method,
        url: new URL(request.url),
        headers: request.headers,
        body: text ? JSON.parse(text) : undefined,
      })
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json(response, { status })
    }),
  )
  return seen
}

describe('PeriodsApiImpl', () => {
  it('lists, reads, creates and summarises periods', async () => {
    const list = record('get', '/api/v1/roster-periods', page([makePeriod()]))
    await periods.list({ page: 0, size: 20, sort: 'startDate,desc' })
    expect(list[0]?.url.searchParams.get('sort')).toBe('startDate,desc')

    record('get', `/api/v1/roster-periods/${PERIOD_ID}`, makePeriod())
    expect((await periods.get(PERIOD_ID)).name).toBe('Januari 2027')

    const created = record('post', '/api/v1/roster-periods', makePeriod(), 201)
    await periods.create({ name: 'Feb', startDate: '2027-02-01', endDate: '2027-02-28' })
    expect(created[0]?.body).toEqual({
      name: 'Feb',
      startDate: '2027-02-01',
      endDate: '2027-02-28',
    })

    record('get', `/api/v1/roster-periods/${PERIOD_ID}/summary`, { pairings: 2 })
    expect((await periods.summary(PERIOD_ID)).pairings).toBe(2)
  })

  it('sends violation filters as query parameters', async () => {
    const seen = record('get', `/api/v1/roster-periods/${PERIOD_ID}/violations`, {
      errors: 0,
      warnings: 0,
      violations: [],
    })
    await periods.violations(PERIOD_ID, { severity: 'ERROR', code: 'FDP_EXCEEDED' })
    expect(Object.fromEntries(seen[0]?.url.searchParams ?? [])).toEqual({
      severity: 'ERROR',
      code: 'FDP_EXCEEDED',
    })
  })

  it('publishes with If-Match and Idempotency-Key', async () => {
    const seen = record('post', `/api/v1/roster-periods/${PERIOD_ID}/publish`, makePeriod())
    await periods.publish(PERIOD_ID, 3, 'key-1')
    expect(seen[0]?.headers.get('If-Match')).toBe('"3"')
    expect(seen[0]?.headers.get('Idempotency-Key')).toBe('key-1')
  })

  it('reopens with a reason and archives with If-Match', async () => {
    const reopened = record('post', `/api/v1/roster-periods/${PERIOD_ID}/reopen`, makePeriod())
    await periods.reopen(PERIOD_ID, 4, 'Koreksi jadwal')
    expect(reopened[0]?.body).toEqual({ reason: 'Koreksi jadwal' })
    expect(reopened[0]?.headers.get('If-Match')).toBe('"4"')

    const archived = record('post', `/api/v1/roster-periods/${PERIOD_ID}/archive`, makePeriod())
    await periods.archive(PERIOD_ID, 5)
    expect(archived[0]?.headers.get('If-Match')).toBe('"5"')
  })

  it('turns PERIOD_HAS_ERRORS into an ApiError with its violations', async () => {
    server.use(
      http.post(`${API}/api/v1/roster-periods/${PERIOD_ID}/publish`, () =>
        HttpResponse.json(
          {
            status: 409,
            code: 'PERIOD_HAS_ERRORS',
            message: 'Periode masih punya galat.',
            violations: [{ code: 'COMPLEMENT_INCOMPLETE', message: 'Kursi kosong.' }],
          },
          { status: 409 },
        ),
      ),
    )
    const error = await periods.publish(PERIOD_ID, 3, 'k').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).code).toBe('PERIOD_HAS_ERRORS')
    expect((error as ApiError).violations).toHaveLength(1)
  })
})

describe('AssignmentsApiImpl', () => {
  it('validates without side effects and creates with an Idempotency-Key', async () => {
    const body = {
      pairingId: PAIRING_ID,
      crewMemberId: uuid(1),
      position: 'CAPTAIN' as const,
      slotNo: 1,
    }
    const validated = record('post', '/api/v1/assignments/validate', { allowed: true })
    expect((await assignments.validate(body)).allowed).toBe(true)
    expect(validated[0]?.body).toEqual(body)

    const created = record('post', '/api/v1/assignments', makeAssignment(1), 201)
    await assignments.create(body, 'key-7')
    expect(created[0]?.headers.get('Idempotency-Key')).toBe('key-7')
  })

  it('replaces with If-Match and removes with If-Match and an optional reason', async () => {
    const id = uuid(5001)
    const replaced = record('put', `/api/v1/assignments/${id}`, makeAssignment(1))
    await assignments.replace(id, 4, { crewMemberId: uuid(2), changeReason: 'Tukar kru' })
    expect(replaced[0]?.headers.get('If-Match')).toBe('"4"')
    expect(replaced[0]?.body).toEqual({ crewMemberId: uuid(2), changeReason: 'Tukar kru' })

    const removed = record('delete', `/api/v1/assignments/${id}`, null, 204)
    await assignments.remove(id, 5)
    await assignments.remove(id, 6, 'Kru sakit')
    expect(removed[0]?.headers.get('If-Match')).toBe('"5"')
    expect(removed[0]?.url.searchParams.has('changeReason')).toBe(false)
    expect(removed[1]?.url.searchParams.get('changeReason')).toBe('Kru sakit')

    const listed = record('get', '/api/v1/assignments', page([]))
    await assignments.list({ periodId: PERIOD_ID, size: 200 })
    expect(listed[0]?.url.searchParams.get('periodId')).toBe(PERIOD_ID)
  })
})

describe('read-only roster APIs', () => {
  it('call the documented paths with their query parameters', async () => {
    const pairingList = record('get', '/api/v1/pairings', page([]))
    await pairings.list({ periodId: PERIOD_ID, unfilled: true })
    expect(pairingList[0]?.url.searchParams.get('unfilled')).toBe('true')

    record('get', `/api/v1/pairings/${PAIRING_ID}`, { id: PAIRING_ID })
    expect((await pairings.get(PAIRING_ID)).id).toBe(PAIRING_ID)

    const cands = record('get', `/api/v1/pairings/${PAIRING_ID}/candidates`, [])
    await pairings.candidates(PAIRING_ID, 'PURSER')
    expect(cands[0]?.url.searchParams.get('position')).toBe('PURSER')
    expect(cands[0]?.url.searchParams.has('slotNo')).toBe(false)
    await pairings.candidates(PAIRING_ID, 'PURSER', 2)
    expect(cands[1]?.url.searchParams.get('slotNo')).toBe('2')

    const crewList = record('get', '/api/v1/crew-members', page([]))
    await crew.list({ status: 'ACTIVE', position: 'CAPTAIN' })
    expect(crewList[0]?.url.searchParams.get('position')).toBe('CAPTAIN')

    const absences = record('get', `/api/v1/crew-members/${uuid(1)}/absences`, [])
    await crew.absences(uuid(1), { from: '2027-01-01', to: '2027-01-31' })
    expect(absences[0]?.url.searchParams.get('to')).toBe('2027-01-31')

    const flightList = record('get', '/api/v1/flights', page([]))
    await flights.list({ periodId: PERIOD_ID })
    expect(flightList[0]?.url.searchParams.get('periodId')).toBe(PERIOD_ID)

    const events = record('get', '/api/v1/audit-events', page([]))
    await audit.list({ periodId: PERIOD_ID, since: '2027-01-01T00:00:00Z', size: 20 })
    expect(events[0]?.url.searchParams.get('since')).toBe('2027-01-01T00:00:00Z')
  })
})
