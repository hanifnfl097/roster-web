import createClient, { type Client, type Middleware } from 'openapi-fetch'
import type { paths } from './generated/schema'

export type ApiClient = Client<paths>

export interface ApiClientOptions {
  /** Awalan asal; jalur kontrak sudah memuat /api/v1. Kosong = asal halaman. */
  baseUrl: string
  /** Access token dari memori sesi, atau null bila belum masuk. */
  getAccessToken: () => string | null
  /** Refresh sekali (single-flight di lapisan sesi); true bila token baru tersedia. */
  refreshSession: () => Promise<boolean>
  /** Pembuat X-Request-Id; bawaan crypto.randomUUID. */
  newRequestId?: () => string
}

/** Jalur yang tidak membawa Bearer dan tidak memicu refresh saat 401. */
const PUBLIC_PATHS = new Set(['/api/v1/auth/login', '/api/v1/auth/refresh'])

export const REQUEST_ID_HEADER = 'X-Request-Id'

/**
 * Satu klien openapi-fetch dengan tiga middleware berurutan (PRD frontend 6):
 * autentikasi, penelusuran (X-Request-Id), dan pemulihan (401 -> refresh -> ulang sekali).
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const send = (request: Request): Promise<Response> => globalThis.fetch(request)
  const client = createClient<paths>({ baseUrl: options.baseUrl, fetch: send })
  const newRequestId = options.newRequestId ?? (() => crypto.randomUUID())
  const replays = new Map<string, { request: Request; token: string | null }>()

  const authentication: Middleware = {
    onRequest({ request, schemaPath }) {
      if (PUBLIC_PATHS.has(schemaPath)) return request
      const token = options.getAccessToken()
      if (token) request.headers.set('Authorization', `Bearer ${token}`)
      return request
    },
  }

  const tracing: Middleware = {
    onRequest({ request }) {
      request.headers.set(REQUEST_ID_HEADER, newRequestId())
      return request
    },
  }

  const recovery: Middleware = {
    onRequest({ request, schemaPath, id }) {
      if (!PUBLIC_PATHS.has(schemaPath)) {
        replays.set(id, { request: request.clone(), token: options.getAccessToken() })
      }
      return request
    },
    async onResponse({ response, schemaPath, id }) {
      const replay = replays.get(id)
      replays.delete(id)
      if (response.status !== 401 || PUBLIC_PATHS.has(schemaPath) || !replay) return response
      if (!(await isUnauthenticated(response))) return response
      // Token sudah diganti permintaan lain sejak permintaan ini dikirim: cukup ulang.
      const current = options.getAccessToken()
      const refreshed =
        current !== null && current !== replay.token ? true : await options.refreshSession()
      const token = options.getAccessToken()
      if (!refreshed || !token) return response
      replay.request.headers.set('Authorization', `Bearer ${token}`)
      replay.request.headers.set(REQUEST_ID_HEADER, newRequestId())
      return send(replay.request)
    },
    onError({ id }) {
      replays.delete(id)
    },
  }

  client.use(authentication, tracing, recovery)
  return client
}

async function isUnauthenticated(response: Response): Promise<boolean> {
  try {
    const body: unknown = await response.clone().json()
    return (body as { code?: unknown } | null)?.code === 'UNAUTHENTICATED'
  } catch {
    return false
  }
}
