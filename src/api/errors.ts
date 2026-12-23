import type { components } from './generated/schema'

type ApiErrorBody = components['schemas']['ApiError']
export type FieldIssue = components['schemas']['FieldIssue']
export type ApiViolation = components['schemas']['Violation']

/** Kode buatan klien untuk kegagalan tanpa respons (bukan dari kontrak). */
export const NETWORK_ERROR = 'NETWORK_ERROR'
/** Kode buatan klien bila respons galat tidak berbentuk ApiError backend. */
export const UNKNOWN_ERROR = 'UNKNOWN_ERROR'

/**
 * Semua kegagalan HTTP menjadi ApiError di satu tempat (PRD frontend 6 dan 17).
 * Komponen tidak menafsirkan respons mentah.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId: string | null
  readonly details: FieldIssue[]
  readonly violations: ApiViolation[]
  readonly currentVersion: number | null
  readonly retryAfterSeconds: number | null

  constructor(init: {
    status: number
    code: string
    message: string
    requestId?: string | null
    details?: FieldIssue[]
    violations?: ApiViolation[]
    currentVersion?: number | null
    retryAfterSeconds?: number | null
    cause?: unknown
  }) {
    super(init.message, { cause: init.cause })
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.requestId = init.requestId ?? null
    this.details = init.details ?? []
    this.violations = init.violations ?? []
    this.currentVersion = init.currentVersion ?? null
    this.retryAfterSeconds = init.retryAfterSeconds ?? null
  }

  get isNetwork(): boolean {
    return this.status === 0
  }

  get isServer(): boolean {
    return this.status >= 500
  }

  static network(cause: unknown): ApiError {
    return new ApiError({ status: 0, code: NETWORK_ERROR, message: '', cause })
  }

  static fromResponse(response: Response, body: unknown): ApiError {
    const parsed = isApiErrorBody(body) ? body : null
    return new ApiError({
      status: response.status,
      code: parsed?.code ?? UNKNOWN_ERROR,
      message: parsed?.message ?? '',
      requestId: parsed?.requestId ?? response.headers.get('X-Request-Id'),
      details: parsed?.details ?? [],
      violations: parsed?.violations ?? [],
      currentVersion: parsed?.currentVersion ?? null,
      retryAfterSeconds: parseRetryAfter(response.headers.get('Retry-After')),
    })
  }
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as { code?: unknown }).code === 'string'
  )
}

function parseRetryAfter(value: string | null): number | null {
  if (value == null || !/^\d+$/.test(value.trim())) return null
  return Number(value.trim())
}

/**
 * Menjalankan satu panggilan openapi-fetch dan mengembalikan data 2xx,
 * atau melempar ApiError untuk galat HTTP dan kegagalan jaringan.
 */
export async function call<D>(
  operation: () => Promise<{ data?: D; error?: unknown; response: Response }>,
): Promise<D> {
  let result: { data?: D; error?: unknown; response: Response }
  try {
    result = await operation()
  } catch (cause) {
    throw ApiError.network(cause)
  }
  if (!result.response.ok) throw ApiError.fromResponse(result.response, result.error)
  return result.data as D
}
