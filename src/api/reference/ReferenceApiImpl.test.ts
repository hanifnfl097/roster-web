import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { createApiClient } from '../client'
import { ReferenceApiImpl } from './ReferenceApiImpl'

const reference = new ReferenceApiImpl(
  createApiClient({ baseUrl: API, getAccessToken: () => 't', refreshSession: async () => false }),
)

describe('ReferenceApiImpl', () => {
  it('sends paging and search as query parameters', async () => {
    let url = ''
    server.use(
      http.get(`${API}/api/v1/airports`, ({ request }) => {
        url = request.url
        return HttpResponse.json({
          content: [],
          page: { number: 0, size: 20, totalElements: 0, totalPages: 0 },
        })
      }),
    )
    await reference.airports({ q: 'CGK', page: 1, size: 50, sort: 'iataCode,asc' })
    const query = new URL(url).searchParams
    expect(Object.fromEntries(query)).toEqual({
      q: 'CGK',
      page: '1',
      size: '50',
      sort: 'iataCode,asc',
    })
  })

  it('sends If-Match with the displayed version on every versioned write', async () => {
    const seen: string[] = []
    const record = ({ request }: { request: Request }) => {
      seen.push(
        `${request.method} ${new URL(request.url).pathname} ${request.headers.get('If-Match')}`,
      )
      return HttpResponse.json({ id: 'x' })
    }
    server.use(
      http.put(`${API}/api/v1/aircraft-types/:id`, record),
      http.put(`${API}/api/v1/aircraft-types/:id/complements`, record),
    )
    await reference.updateAircraftType('t1', 5, { code: 'A320', name: 'A320' })
    await reference.setComplements('t1', 6, [{ position: 'CAPTAIN', requiredCount: 1 }])
    expect(seen).toEqual([
      'PUT /api/v1/aircraft-types/t1 "5"',
      'PUT /api/v1/aircraft-types/t1/complements "6"',
    ])
  })

  it('reads single resources and creates new ones', async () => {
    server.use(
      http.get(`${API}/api/v1/airports/:id`, ({ params }) => HttpResponse.json({ id: params.id })),
      http.get(`${API}/api/v1/aircraft-types/:id`, ({ params }) =>
        HttpResponse.json({ id: params.id }),
      ),
      http.get(`${API}/api/v1/aircraft-types`, () => HttpResponse.json({ content: [] })),
      http.post(`${API}/api/v1/airports`, () =>
        HttpResponse.json({ id: 'new-a' }, { status: 201 }),
      ),
      http.post(`${API}/api/v1/aircraft-types`, () =>
        HttpResponse.json({ id: 'new-t' }, { status: 201 }),
      ),
    )
    await expect(reference.airport('a1')).resolves.toEqual({ id: 'a1' })
    await expect(reference.aircraftType('t1')).resolves.toEqual({ id: 't1' })
    await expect(reference.aircraftTypes()).resolves.toEqual({ content: [] })
    await expect(
      reference.createAirport({ iataCode: 'SUB', name: 'B', city: 'C', timezone: 'Asia/Jakarta' }),
    ).resolves.toEqual({ id: 'new-a' })
    await expect(reference.createAircraftType({ code: 'B737', name: 'B' })).resolves.toEqual({
      id: 'new-t',
    })
  })
})
