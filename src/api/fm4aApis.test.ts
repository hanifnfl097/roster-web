import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { page, uuid } from '@/test/factories'
import { AuditApiImpl } from './audit/AuditApiImpl'
import { createApiClient } from './client'
import { CrewApiImpl } from './crew/CrewApiImpl'
import { FlightsApiImpl } from './flights/FlightsApiImpl'
import { PairingsApiImpl } from './pairings/PairingsApiImpl'
import { ReportsApiImpl } from './reports/ReportsApiImpl'
import { UsersApiImpl } from './users/UsersApiImpl'

const client = createApiClient({
  baseUrl: API,
  getAccessToken: () => 't',
  refreshSession: async () => false,
})
const crew = new CrewApiImpl(client)
const flights = new FlightsApiImpl(client)
const pairings = new PairingsApiImpl(client)
const users = new UsersApiImpl(client)
const audit = new AuditApiImpl(client)
const reports = new ReportsApiImpl(client)

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'
interface Seen {
  method: string
  path: string
  ifMatch: string | null
  body: unknown
  query: string
}

/** Merekam setiap permintaan ke jalur ini dan menjawab dengan json (atau 204 tanpa isi). */
function record(method: Method, path: string, json: unknown = {}, status = 200): Seen[] {
  const seen: Seen[] = []
  server.use(
    http[method](`${API}${path}`, async ({ request }) => {
      const text = ['POST', 'PUT', 'PATCH'].includes(request.method) ? await request.text() : ''
      seen.push({
        method: request.method,
        path: new URL(request.url).pathname,
        ifMatch: request.headers.get('If-Match'),
        body: text ? JSON.parse(text) : null,
        query: new URL(request.url).searchParams.toString(),
      })
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json(json as object, { status })
    }),
  )
  return seen
}

const ID = uuid(1)
const SUB = uuid(2)
const crewBody = {
  employeeNo: 'AD-1200',
  fullName: 'Nama Fiktif',
  roleGroup: 'CABIN' as const,
  position: 'PURSER' as const,
  baseAirportId: uuid(3),
  hiredOn: '2026-11-01',
}

describe('CrewApiImpl (FM4a)', () => {
  it('creates without If-Match and updates with it', async () => {
    const created = record('post', '/api/v1/crew-members', { id: ID }, 201)
    await crew.create(crewBody)
    expect(created[0]).toMatchObject({ ifMatch: null, body: crewBody })

    const updated = record('put', '/api/v1/crew-members/:id', { id: ID })
    await crew.update(ID, 4, { ...crewBody, status: 'INACTIVE' })
    expect(updated[0]).toMatchObject({ ifMatch: '"4"', path: `/api/v1/crew-members/${ID}` })
  })

  it('manages qualifications, credentials and absences with versions on change', async () => {
    record('get', '/api/v1/crew-members/:id/qualifications', [])
    expect(await crew.qualifications(ID)).toEqual([])
    const removedQ = record('delete', '/api/v1/crew-members/:id/qualifications/:qid', null, 204)
    await crew.removeQualification(ID, SUB, 2)
    expect(removedQ[0]).toMatchObject({
      ifMatch: '"2"',
      path: `/api/v1/crew-members/${ID}/qualifications/${SUB}`,
    })

    const addedC = record('post', '/api/v1/crew-members/:id/credentials', { id: SUB }, 201)
    const credential = {
      type: 'MEDICAL' as const,
      validFrom: '2026-01-01',
      validUntil: '2027-01-01',
    }
    await crew.addCredential(ID, credential)
    expect(addedC[0]?.body).toEqual(credential)
    const renewed = record('put', '/api/v1/crew-members/:id/credentials/:cid', { id: SUB })
    await crew.updateCredential(ID, SUB, 5, credential)
    expect(renewed[0]?.ifMatch).toBe('"5"')

    const removedA = record('delete', '/api/v1/crew-members/:id/absences/:aid', null, 204)
    await crew.removeAbsence(ID, SUB, 1)
    expect(removedA[0]).toMatchObject({ ifMatch: '"1"' })
  })

  it('reads the schedule and limits of one crew member', async () => {
    const schedule = record('get', '/api/v1/crew-members/:id/schedule', { items: [] })
    await crew.schedule(ID, { from: '2027-02-01', to: '2027-02-28' })
    expect(schedule[0]?.query).toBe('from=2027-02-01&to=2027-02-28')
    const limits = record('get', '/api/v1/crew-members/:id/limits', { limits: [] })
    await crew.limits(ID, '2027-02-28')
    expect(limits[0]?.query).toBe('asOf=2027-02-28')
  })
})

describe('FlightsApiImpl, PairingsApiImpl (FM4a)', () => {
  it('writes flights with If-Match on update and delete', async () => {
    const updated = record('put', '/api/v1/flights/:id', { id: ID })
    await flights.update(ID, 3, {
      flightNo: 'AD901',
      aircraftTypeId: SUB,
      originId: uuid(4),
      destinationId: uuid(5),
      schedDeparture: '2027-02-10T01:00:00Z',
      schedArrival: '2027-02-10T02:30:00Z',
    })
    expect(updated[0]?.ifMatch).toBe('"3"')
    const removed = record('delete', '/api/v1/flights/:id', null, 204)
    await flights.remove(ID, 3)
    expect(removed[0]?.ifMatch).toBe('"3"')
  })

  it('replaces legs as { legs } with If-Match and deletes with If-Match', async () => {
    const legs = [{ flightId: SUB, dutyNo: 1, legNo: 1 }]
    const replaced = record('put', '/api/v1/pairings/:id/legs', { id: ID })
    await pairings.replaceLegs(ID, 7, legs)
    expect(replaced[0]).toMatchObject({ ifMatch: '"7"', body: { legs } })
    const removed = record('delete', '/api/v1/pairings/:id', null, 204)
    await pairings.remove(ID, 7)
    expect(removed[0]?.ifMatch).toBe('"7"')
  })
})

describe('UsersApiImpl, AuditApiImpl, ReportsApiImpl', () => {
  it('lists, creates and patches users', async () => {
    const list = record('get', '/api/v1/users', page([]))
    await users.list({ role: 'CREW', enabled: true, page: 0, size: 20 })
    expect(list[0]?.query).toBe('role=CREW&enabled=true&page=0&size=20')
    const patched = record('patch', '/api/v1/users/:id', { id: ID })
    await users.update(ID, 2, { enabled: false })
    expect(patched[0]).toMatchObject({ method: 'PATCH', ifMatch: '"2"', body: { enabled: false } })
  })

  it('reads one audit event and the workload report of a period', async () => {
    const one = record('get', '/api/v1/audit-events/:id', { id: ID })
    await audit.get(ID)
    expect(one[0]?.path).toBe(`/api/v1/audit-events/${ID}`)
    const report = record('get', '/api/v1/reports/workload', { crew: [], positions: [] })
    await reports.workload(SUB)
    expect(report[0]?.query).toBe(`periodId=${SUB}`)
  })

  it('downloads the roster CSV of a period as a blob with the bearer header', async () => {
    let accept: string | null = null
    let auth: string | null = null
    let query = ''
    server.use(
      http.get(`${API}/api/v1/reports/roster.csv`, ({ request }) => {
        accept = request.headers.get('Accept')
        auth = request.headers.get('Authorization')
        query = new URL(request.url).search
        return new HttpResponse('\uFEFFKode pairing,Lapor\r\n', {
          headers: { 'Content-Type': 'text/csv;charset=UTF-8' },
        })
      }),
    )
    const blob = await reports.rosterCsv(SUB)
    expect(await blob.text()).toContain('Kode pairing,Lapor')
    expect(accept).toBe('text/csv')
    expect(auth).toMatch(/^Bearer /)
    expect(query).toBe(`?periodId=${SUB}`)
  })
})
