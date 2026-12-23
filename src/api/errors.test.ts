import { describe, expect, it } from 'vitest'
import { ApiError, call, NETWORK_ERROR, UNKNOWN_ERROR } from './errors'

function response(status: number, headers: Record<string, string> = {}): Response {
  return new Response(null, { status, headers })
}

describe('ApiError.fromResponse', () => {
  it('reads the backend error shape', () => {
    const error = ApiError.fromResponse(response(409, { 'Retry-After': '12' }), {
      status: 409,
      code: 'VERSION_CONFLICT',
      message: 'Data sudah diubah',
      requestId: 'req-9',
      currentVersion: 4,
      details: [{ field: 'name', issue: 'x' }],
      violations: [{ code: 'R', severity: 'ERROR', message: 'm' }],
    })
    expect(error).toMatchObject({
      status: 409,
      code: 'VERSION_CONFLICT',
      message: 'Data sudah diubah',
      requestId: 'req-9',
      currentVersion: 4,
      retryAfterSeconds: 12,
    })
    expect(error.details).toHaveLength(1)
    expect(error.violations).toHaveLength(1)
    expect(error.isNetwork).toBe(false)
  })

  it('falls back when the body is not an ApiError', () => {
    const error = ApiError.fromResponse(
      response(502, { 'X-Request-Id': 'hdr-1', 'Retry-After': 'soon' }),
      '<html>',
    )
    expect(error).toMatchObject({
      status: 502,
      code: UNKNOWN_ERROR,
      requestId: 'hdr-1',
      retryAfterSeconds: null,
    })
    expect(error.isServer).toBe(true)
  })
})

describe('call', () => {
  it('returns data for 2xx', async () => {
    await expect(
      call(async () => ({ data: { ok: true }, response: response(200) })),
    ).resolves.toEqual({ ok: true })
  })

  it('throws ApiError for non-2xx', async () => {
    await expect(
      call(async () => ({
        error: { code: 'NOT_FOUND', message: 'tidak ada' },
        response: response(404),
      })),
    ).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' })
  })

  it('turns thrown fetch failures into a network ApiError', async () => {
    const promise = call(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toMatchObject({ status: 0, code: NETWORK_ERROR, isNetwork: true })
  })
})
