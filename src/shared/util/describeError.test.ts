import { describe, expect, it } from 'vitest'
import { ApiError, NETWORK_ERROR } from '@/api/errors'
import { describeError, shouldRetryQuery, type ErrorPresentation } from './describeError'

function apiError(
  code: string,
  status: number,
  extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {},
) {
  return new ApiError({ code, status, message: `pesan ${code}`, requestId: 'req-1', ...extra })
}

const violation = {
  code: 'REST_TOO_SHORT',
  severity: 'ERROR' as const,
  message: 'Istirahat kurang',
}

/** Satu baris per kode di matriks galat PRD frontend 17. */
const MATRIX: [string, number, ErrorPresentation['kind']][] = [
  ['VALIDATION_FAILED', 400, 'fields'],
  ['MALFORMED_REQUEST', 400, 'toast'],
  ['UNAUTHENTICATED', 401, 'session'],
  ['INVALID_CREDENTIALS', 401, 'inline'],
  ['ACCOUNT_LOCKED', 423, 'inline'],
  ['FORBIDDEN', 403, 'forbidden'],
  ['NOT_FOUND', 404, 'not-found'],
  ['VERSION_CONFLICT', 409, 'version-conflict'],
  ['DUPLICATE_RESOURCE', 409, 'fields'],
  ['PERIOD_NOT_EDITABLE', 409, 'toast'],
  ['STATE_TRANSITION_INVALID', 409, 'toast'],
  ['SOLVER_RUN_ACTIVE', 409, 'solver-active'],
  ['ASSIGNMENT_REJECTED', 422, 'violations'],
  ['PAIRING_INVALID', 422, 'violations'],
  ['PERIOD_HAS_ERRORS', 422, 'violations'],
  ['SWAP_ILLEGAL', 422, 'violations'],
  ['LEAVE_CONFLICTS_WITH_ASSIGNMENTS', 409, 'violations'],
  ['IDEMPOTENCY_KEY_REUSED', 422, 'toast'],
  ['PRECONDITION_REQUIRED', 428, 'toast'],
  ['RATE_LIMITED', 429, 'rate-limited'],
  ['INTERNAL_ERROR', 500, 'unavailable'],
]

describe('describeError', () => {
  it.each(MATRIX)('%s (%i) is shown as %s', (code, status, kind) => {
    expect(describeError(apiError(code, status)).kind).toBe(kind)
  })

  it('maps field issues and keeps the API summary', () => {
    const result = describeError(
      apiError('VALIDATION_FAILED', 400, {
        details: [
          { field: 'username', issue: 'wajib diisi' },
          { field: 'username', issue: 'kedua' },
          { field: '', issue: 'tanpa kolom' },
        ],
      }),
    )
    expect(result).toEqual({
      kind: 'fields',
      fields: { username: 'wajib diisi' },
      summary: 'pesan VALIDATION_FAILED',
    })
  })

  it('passes violations and API text through unchanged', () => {
    const result = describeError(apiError('ASSIGNMENT_REJECTED', 422, { violations: [violation] }))
    expect(result).toEqual({
      kind: 'violations',
      code: 'ASSIGNMENT_REJECTED',
      message: 'pesan ASSIGNMENT_REJECTED',
      violations: [violation],
    })
  })

  it('uses API messages for state errors and asks for a reload', () => {
    expect(describeError(apiError('PERIOD_NOT_EDITABLE', 409))).toMatchObject({
      kind: 'toast',
      message: 'pesan PERIOD_NOT_EDITABLE',
      messageKey: null,
      reload: true,
    })
  })

  it('uses client messages for client bugs', () => {
    expect(describeError(apiError('IDEMPOTENCY_KEY_REUSED', 422))).toMatchObject({
      messageKey: 'errors.idempotencyReused',
      message: null,
    })
    expect(describeError(apiError('MALFORMED_REQUEST', 400))).toMatchObject({
      messageKey: 'errors.malformed',
    })
  })

  it('carries currentVersion and Retry-After', () => {
    expect(describeError(apiError('VERSION_CONFLICT', 409, { currentVersion: 4 }))).toEqual({
      kind: 'version-conflict',
      currentVersion: 4,
    })
    expect(describeError(apiError('RATE_LIMITED', 429, { retryAfterSeconds: 30 }))).toMatchObject({
      retryAfterSeconds: 30,
    })
  })

  it('treats network failures and unknown 5xx as unavailable', () => {
    expect(describeError(ApiError.network(new TypeError('Failed to fetch')))).toEqual({
      kind: 'unavailable',
      messageKey: 'errors.network',
      network: true,
      requestId: null,
    })
    expect(describeError(apiError('BAD_GATEWAY', 502))).toMatchObject({
      kind: 'unavailable',
      network: false,
    })
    expect(NETWORK_ERROR).toBe('NETWORK_ERROR')
  })

  it('falls back to the API message for unknown 4xx codes', () => {
    expect(describeError(apiError('METHOD_NOT_ALLOWED', 405))).toMatchObject({
      kind: 'toast',
      message: 'pesan METHOD_NOT_ALLOWED',
    })
    expect(describeError(apiError('PAYLOAD_TOO_LARGE', 413, { message: '' }))).toMatchObject({
      kind: 'toast',
      message: null,
      messageKey: 'errors.generic',
    })
  })
})

describe('shouldRetryQuery', () => {
  it('retries network and 5xx at most twice, never 4xx', () => {
    const network = ApiError.network(new TypeError('x'))
    const server = apiError('INTERNAL_ERROR', 500)
    const client = apiError('NOT_FOUND', 404)
    expect(shouldRetryQuery(0, network)).toBe(true)
    expect(shouldRetryQuery(1, server)).toBe(true)
    expect(shouldRetryQuery(2, server)).toBe(false)
    expect(shouldRetryQuery(0, client)).toBe(false)
    expect(shouldRetryQuery(0, new Error('x'))).toBe(false)
    expect(shouldRetryQuery(0, null)).toBe(false)
  })
})
