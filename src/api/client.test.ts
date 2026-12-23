import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { makeMe, makeTokens } from '@/test/factories'
import { createApiClient, REQUEST_ID_HEADER } from './client'
import { AuthApiImpl } from './auth/AuthApiImpl'
import { ApiError } from './errors'
import { ReferenceApiImpl } from './reference/ReferenceApiImpl'

function setup(token: { value: string | null }, refresh = vi.fn(async () => false)) {
  let n = 0
  const client = createApiClient({
    baseUrl: API,
    getAccessToken: () => token.value,
    refreshSession: refresh,
    newRequestId: () => `rid-${++n}`,
  })
  return { client, auth: new AuthApiImpl(client), reference: new ReferenceApiImpl(client), refresh }
}

describe('createApiClient', () => {
  it('adds Bearer and a fresh X-Request-Id', async () => {
    const seen: { auth: string | null; rid: string | null }[] = []
    server.use(
      http.get(`${API}/api/v1/auth/me`, ({ request }) => {
        seen.push({
          auth: request.headers.get('Authorization'),
          rid: request.headers.get(REQUEST_ID_HEADER),
        })
        return HttpResponse.json(makeMe())
      }),
    )
    const { auth } = setup({ value: 'tok-1' })
    await auth.me()
    await auth.me()
    expect(seen).toEqual([
      { auth: 'Bearer tok-1', rid: 'rid-1' },
      { auth: 'Bearer tok-1', rid: 'rid-2' },
    ])
  })

  it('never sends Bearer to login and refresh', async () => {
    const headers: (string | null)[] = []
    server.use(
      http.post(`${API}/api/v1/auth/login`, ({ request }) => {
        headers.push(request.headers.get('Authorization'))
        return HttpResponse.json(makeTokens())
      }),
      http.post(`${API}/api/v1/auth/refresh`, ({ request }) => {
        headers.push(request.headers.get('Authorization'))
        return HttpResponse.json(makeTokens())
      }),
    )
    const { auth } = setup({ value: 'tok-1' })
    await auth.login({ username: 'u', password: 'p' })
    await auth.refresh('r')
    expect(headers).toEqual([null, null])
  })

  it('refreshes once on 401 UNAUTHENTICATED and replays the request with the new token', async () => {
    const token = { value: 'old' as string | null }
    const refresh = vi.fn(async () => {
      token.value = 'new'
      return true
    })
    const bodies: unknown[] = []
    server.use(
      http.put(`${API}/api/v1/airports/:id`, async ({ request }) => {
        bodies.push(await request.json())
        if (request.headers.get('Authorization') !== 'Bearer new')
          return errorResponse('UNAUTHENTICATED', 401)
        return HttpResponse.json({ id: 'a1', version: 3, ifMatch: request.headers.get('If-Match') })
      }),
    )
    const { reference } = setup(token, refresh)
    const result = await reference.updateAirport('a1', 2, {
      iataCode: 'CGK',
      name: 'Bandara',
      city: 'Kota',
      timezone: 'Asia/Jakarta',
    })
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(result).toMatchObject({ version: 3, ifMatch: '"2"' })
    expect(bodies).toHaveLength(2)
    expect(bodies[1]).toEqual(bodies[0])
  })

  it('returns the original 401 when refresh fails', async () => {
    server.use(http.get(`${API}/api/v1/auth/me`, () => errorResponse('UNAUTHENTICATED', 401)))
    const { auth, refresh } = setup({ value: 'old' })
    await expect(auth.me()).rejects.toMatchObject({ status: 401, code: 'UNAUTHENTICATED' })
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('does not refresh for other 401 codes or for login', async () => {
    server.use(
      http.get(`${API}/api/v1/auth/me`, () => errorResponse('SOMETHING_ELSE', 401)),
      http.post(`${API}/api/v1/auth/login`, () => errorResponse('INVALID_CREDENTIALS', 401)),
    )
    const { auth, refresh } = setup({ value: 'tok' })
    await expect(auth.me()).rejects.toMatchObject({ code: 'SOMETHING_ELSE' })
    await expect(auth.login({ username: 'u', password: 'x' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    })
    expect(refresh).not.toHaveBeenCalled()
  })

  it('reports network failures as ApiError with status 0', async () => {
    server.use(http.get(`${API}/api/v1/auth/me`, () => HttpResponse.error()))
    const { auth } = setup({ value: 'tok' })
    const error = await auth.me().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isNetwork).toBe(true)
  })
})
