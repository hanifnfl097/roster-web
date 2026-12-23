import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTestApp } from '@/test/app'
import { makeMe, makeTokens } from '@/test/factories'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { REFRESH_TOKEN_KEY, SessionService, type VisibilitySource } from './sessionService'
import { expectDefined } from '@/test/expectDefined'
import { useSessionStore } from './sessionStore'

function loginHandler(tokens = makeTokens({ accessToken: 'access-a', refreshToken: 'refresh-a' })) {
  return http.post(`${API}/api/v1/auth/login`, () => HttpResponse.json(tokens))
}

afterEach(() => {
  vi.useRealTimers()
})

describe('SessionService', () => {
  it('keeps the access token in memory and only the refresh token in sessionStorage', async () => {
    server.use(loginHandler())
    const { session, store } = createTestApp()
    const user = await session.login('scheduler1', 'rahasia')
    expect(user.role).toBe('SCHEDULER')
    expect(store.accessToken).toBe('access-a')
    expect(store.isAuthenticated).toBe(true)
    expect(window.sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-a')
    expect(Object.keys(window.sessionStorage)).toEqual([REFRESH_TOKEN_KEY])
    expect(JSON.stringify(window.sessionStorage)).not.toContain('access-a')
    expect(window.localStorage.length).toBe(0)
  })

  it('sends one refresh for three simultaneous 401 responses (single-flight)', async () => {
    let refreshCalls = 0
    server.use(
      loginHandler(),
      http.post(`${API}/api/v1/auth/refresh`, async ({ request }) => {
        refreshCalls += 1
        expect(await request.json()).toEqual({ refreshToken: 'refresh-a' })
        return HttpResponse.json(makeTokens({ accessToken: 'access-b', refreshToken: 'refresh-b' }))
      }),
      http.get(`${API}/api/v1/auth/me`, ({ request }) =>
        request.headers.get('Authorization') === 'Bearer access-b'
          ? HttpResponse.json(makeMe())
          : errorResponse('UNAUTHENTICATED', 401),
      ),
    )
    const { session, apis, store } = createTestApp()
    await session.login('scheduler1', 'rahasia')
    const results = await Promise.all([apis.auth.me(), apis.auth.me(), apis.auth.me()])
    expect(results.map((me) => me.username)).toEqual(['scheduler1', 'scheduler1', 'scheduler1'])
    expect(refreshCalls).toBe(1)
    expect(store.accessToken).toBe('access-b')
    expect(window.sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-b')
  })

  it('ends the session when refresh is rejected', async () => {
    server.use(
      loginHandler(),
      http.post(`${API}/api/v1/auth/refresh`, () => errorResponse('UNAUTHENTICATED', 401)),
      http.get(`${API}/api/v1/auth/me`, () => errorResponse('UNAUTHENTICATED', 401)),
    )
    const app = createTestApp()
    await app.session.login('scheduler1', 'rahasia')
    await expect(app.apis.auth.me()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' })
    expect(app.expired.count).toBe(1)
    expect(app.store.isAuthenticated).toBe(false)
    expect(window.sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('keeps the session when refresh fails only because of the network', async () => {
    server.use(
      loginHandler(),
      http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.error()),
      http.get(`${API}/api/v1/auth/me`, () => errorResponse('UNAUTHENTICATED', 401)),
    )
    const app = createTestApp()
    await app.session.login('scheduler1', 'rahasia')
    await expect(app.apis.auth.me()).rejects.toMatchObject({ status: 401 })
    expect(app.expired.count).toBe(0)
    expect(window.sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-a')
  })

  it('restores a stored session with refresh then /auth/me', async () => {
    window.sessionStorage.setItem(REFRESH_TOKEN_KEY, 'stored')
    const order: string[] = []
    server.use(
      http.post(`${API}/api/v1/auth/refresh`, () => {
        order.push('refresh')
        return HttpResponse.json(makeTokens({ accessToken: 'access-r', user: undefined }))
      }),
      http.get(`${API}/api/v1/auth/me`, () => {
        order.push('me')
        return HttpResponse.json(makeMe({ username: 'ad-1001', role: 'CREW' }))
      }),
    )
    const { session, store } = createTestApp()
    await session.restore()
    expect(order).toEqual(['refresh', 'me'])
    expect(store.isAuthenticated).toBe(true)
    expect(store.role).toBe('CREW')
  })

  it('shows the login page when there is no stored session or restoring fails', async () => {
    const first = createTestApp()
    await first.session.restore()
    expect(first.store.status).toBe('anonymous')

    window.sessionStorage.setItem(REFRESH_TOKEN_KEY, 'stale')
    server.use(http.post(`${API}/api/v1/auth/refresh`, () => errorResponse('UNAUTHENTICATED', 401)))
    const second = createTestApp()
    await second.session.restore()
    expect(second.store.status).toBe('anonymous')
    expect(second.expired.count).toBe(0)
    expect(window.sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('clears the local session on logout even when the backend fails', async () => {
    let logoutBody: unknown = null
    server.use(
      loginHandler(),
      http.post(`${API}/api/v1/auth/logout`, async ({ request }) => {
        logoutBody = await request.json()
        return errorResponse('INTERNAL_ERROR', 500)
      }),
    )
    const { session, store } = createTestApp()
    await session.login('scheduler1', 'rahasia')
    await session.logout()
    expect(logoutBody).toEqual({ refreshToken: 'refresh-a' })
    expect(store.accessToken).toBeNull()
    expect(store.status).toBe('anonymous')
    expect(window.sessionStorage.length).toBe(0)
  })

  it('refreshes 60 seconds before expiry while the tab is visible', async () => {
    vi.useFakeTimers()
    let refreshCalls = 0
    server.use(
      loginHandler(makeTokens({ accessToken: 'a1', refreshToken: 'r1', expiresInSeconds: 120 })),
      http.post(`${API}/api/v1/auth/refresh`, () => {
        refreshCalls += 1
        return HttpResponse.json(
          makeTokens({ accessToken: 'a2', refreshToken: 'r2', expiresInSeconds: 900 }),
        )
      }),
    )
    const { session, store } = createTestApp()
    await session.login('scheduler1', 'rahasia')
    await vi.advanceTimersByTimeAsync(59_000)
    expect(refreshCalls).toBe(0)
    await vi.advanceTimersByTimeAsync(1_000)
    await vi.waitFor(() => expect(store.accessToken).toBe('a2'))
    expect(refreshCalls).toBe(1)
  })

  it('defers the scheduled refresh until the tab becomes visible', async () => {
    vi.useFakeTimers()
    let visible = false
    let notify: (() => void) | null = null
    const visibility: VisibilitySource = {
      isVisible: () => visible,
      onBecameVisible: (listener) => {
        notify = listener
        return () => {
          notify = null
        }
      },
    }
    let refreshCalls = 0
    server.use(
      loginHandler(makeTokens({ accessToken: 'a1', refreshToken: 'r1', expiresInSeconds: 60 })),
      http.post(`${API}/api/v1/auth/refresh`, () => {
        refreshCalls += 1
        return HttpResponse.json(makeTokens({ accessToken: 'a2', refreshToken: 'r2' }))
      }),
    )
    const app = createTestApp()
    const session = new SessionService({
      auth: app.apis.auth,
      store: useSessionStore(app.pinia),
      storage: window.sessionStorage,
      onExpired: () => undefined,
      visibility,
    })
    await session.login('scheduler1', 'rahasia')
    await vi.advanceTimersByTimeAsync(10)
    expect(refreshCalls).toBe(0)
    expect(notify).not.toBeNull()
    visible = true
    expectDefined(notify as (() => void) | null, 'pendengar visibilitas')()
    await vi.waitFor(() => expect(refreshCalls).toBe(1))
  })
})
