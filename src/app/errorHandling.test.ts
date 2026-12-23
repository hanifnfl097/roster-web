import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { createGlobalErrorHandler } from './errorHandling'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? `${key}:${JSON.stringify(params)}` : key

function handle(error: unknown) {
  const add = vi.fn()
  createGlobalErrorHandler({ add }, t)(error)
  return add
}

describe('createGlobalErrorHandler', () => {
  it('shows API text with the request id', () => {
    const add = handle(
      new ApiError({
        status: 409,
        code: 'PERIOD_NOT_EDITABLE',
        message: 'Periode terkunci',
        requestId: 'r1',
      }),
    )
    expect(add).toHaveBeenCalledWith({
      severity: 'error',
      summary: 'Periode terkunci',
      detail: 'common.requestId:{"id":"r1"}',
    })
  })

  it('uses client messages for network, forbidden and unknown errors', () => {
    expect(handle(ApiError.network(new TypeError('x'))).mock.calls[0]?.[0]).toMatchObject({
      summary: 'errors.network',
    })
    expect(
      handle(new ApiError({ status: 403, code: 'FORBIDDEN', message: '' })).mock.calls[0]?.[0],
    ).toMatchObject({
      summary: 'errors.forbidden',
    })
    expect(handle(new Error('boom')).mock.calls[0]?.[0]).toMatchObject({
      summary: 'errors.unexpected',
    })
    expect(
      handle(new ApiError({ status: 404, code: 'NOT_FOUND', message: '' })).mock.calls[0]?.[0],
    ).toMatchObject({
      summary: 'pages.notFoundBody',
    })
  })

  it('stays silent for session errors handled elsewhere', () => {
    expect(
      handle(new ApiError({ status: 401, code: 'UNAUTHENTICATED', message: '' })),
    ).not.toHaveBeenCalled()
  })

  it('falls back to the API message for screen-specific errors', () => {
    const add = handle(
      new ApiError({ status: 422, code: 'ASSIGNMENT_REJECTED', message: 'Ditolak' }),
    )
    expect(add.mock.calls[0]?.[0]).toMatchObject({ summary: 'Ditolak' })
  })
})
