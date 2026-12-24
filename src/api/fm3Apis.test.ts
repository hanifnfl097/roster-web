import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { page, uuid } from '@/test/factories'
import { createApiClient } from './client'
import { LeaveApiImpl } from './leave/LeaveApiImpl'
import { SolverApiImpl } from './solver/SolverApiImpl'
import { SwapsApiImpl } from './swaps/SwapsApiImpl'

const client = createApiClient({
  baseUrl: API,
  getAccessToken: () => 't',
  refreshSession: async () => false,
})
const leave = new LeaveApiImpl(client)
const swaps = new SwapsApiImpl(client)
const solver = new SolverApiImpl(client)

interface Seen {
  method: string
  path: string
  ifMatch: string | null
  key: string | null
  body: unknown
  query: string
}

/** Merekam setiap permintaan ke jalur ini dan menjawab dengan json. */
function record(method: 'get' | 'post', path: string, json: unknown, status = 200): Seen[] {
  const seen: Seen[] = []
  server.use(
    http[method](`${API}${path}`, async ({ request }) => {
      const text = request.method === 'POST' ? await request.text() : ''
      seen.push({
        method: request.method,
        path: new URL(request.url).pathname,
        ifMatch: request.headers.get('If-Match'),
        key: request.headers.get('Idempotency-Key'),
        body: text ? JSON.parse(text) : null,
        query: new URL(request.url).searchParams.toString(),
      })
      return HttpResponse.json(json as object, { status })
    }),
  )
  return seen
}

describe('LeaveApiImpl', () => {
  it('lists with filters and creates without extra headers', async () => {
    const list = record('get', '/api/v1/leave-requests', page([]))
    await leave.list({ status: 'PENDING', sort: 'createdAt,asc', page: 0, size: 20 })
    expect(list[0]?.query).toBe('status=PENDING&sort=createdAt%2Casc&page=0&size=20')

    const created = record('post', '/api/v1/leave-requests', { id: uuid(1) }, 201)
    await leave.create({ type: 'ANNUAL_LEAVE', startDate: '2027-02-10', endDate: '2027-02-12' })
    expect(created[0]).toMatchObject({ ifMatch: null, key: null })
    expect(created[0]?.body).toEqual({
      type: 'ANNUAL_LEAVE',
      startDate: '2027-02-10',
      endDate: '2027-02-12',
    })
  })

  it('approves and rejects with If-Match; cancel has no version', async () => {
    const approve = record('post', '/api/v1/leave-requests/:id/approve', { id: uuid(1) })
    const reject = record('post', '/api/v1/leave-requests/:id/reject', { id: uuid(1) })
    const cancel = record('post', '/api/v1/leave-requests/:id/cancel', { id: uuid(1) })
    await leave.approve(uuid(1), 3)
    await leave.reject(uuid(1), 4, 'Kru pengganti tidak ada')
    await leave.cancel(uuid(1))
    expect(approve[0]).toMatchObject({ ifMatch: '"3"', body: {} })
    expect(reject[0]).toMatchObject({ ifMatch: '"4"', body: { note: 'Kru pengganti tidak ada' } })
    expect(cancel[0]).toMatchObject({ ifMatch: null, body: null })
  })
})

describe('SwapsApiImpl', () => {
  it('asks for options of one assignment and creates with an Idempotency-Key', async () => {
    const options = record('get', '/api/v1/me/swap-options', { candidates: [] })
    await swaps.options(uuid(7))
    expect(options[0]?.query).toBe(`assignmentId=${uuid(7)}`)

    const create = record('post', '/api/v1/swap-requests', { id: uuid(2) }, 201)
    await swaps.create({ requesterAssignmentId: uuid(7), targetCrewMemberId: uuid(8) }, 'key-1')
    expect(create[0]).toMatchObject({ key: 'key-1' })
  })

  it('sends If-Match on every transition', async () => {
    const paths = ['accept', 'decline', 'cancel', 'approve', 'reject'] as const
    const seen = Object.fromEntries(
      paths.map((p) => [p, record('post', `/api/v1/swap-requests/:id/${p}`, { id: uuid(2) })]),
    )
    await swaps.accept(uuid(2), 1)
    await swaps.decline(uuid(2), 2)
    await swaps.cancel(uuid(2), 3)
    await swaps.approve(uuid(2), 4, 'Oke')
    await swaps.reject(uuid(2), 5, 'Melewati batas')
    expect(paths.map((p) => seen[p]?.[0]?.ifMatch)).toEqual(['"1"', '"2"', '"3"', '"4"', '"5"'])
    expect(seen.approve?.[0]?.body).toEqual({ note: 'Oke' })
    expect(seen.reject?.[0]?.body).toEqual({ note: 'Melewati batas' })
  })
})

describe('SolverApiImpl', () => {
  it('reads the history as a list and starts with an Idempotency-Key', async () => {
    const history = record('get', '/api/v1/roster-periods/:periodId/solver-runs', [
      { id: uuid(3), status: 'SUCCEEDED' },
    ])
    const runs = await solver.history(uuid(9))
    expect(runs).toHaveLength(1)
    expect(history[0]?.path).toBe(`/api/v1/roster-periods/${uuid(9)}/solver-runs`)

    const start = record(
      'post',
      '/api/v1/roster-periods/:periodId/solver-runs',
      { id: uuid(4), status: 'QUEUED' },
      202,
    )
    const run = await solver.start(
      uuid(9),
      { timeLimitSeconds: 60, lockExisting: true, weights: { fairness: 5 } },
      'key-2',
    )
    expect(run.status).toBe('QUEUED')
    expect(start[0]).toMatchObject({ key: 'key-2' })
  })

  it('accepts selected suggestions', async () => {
    const accept = record('post', '/api/v1/solver-runs/:id/accept', { created: [], rejected: [] })
    await solver.accept(uuid(4), { mode: 'SELECTED', suggestionIds: [uuid(5)] })
    expect(accept[0]?.body).toEqual({ mode: 'SELECTED', suggestionIds: [uuid(5)] })
  })
})
