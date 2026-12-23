import { http, HttpResponse } from 'msw'
import type { components } from '@/api/generated/schema'

export const API = 'http://localhost'

type ApiErrorBody = components['schemas']['ApiError']

/** Respons galat berbentuk ApiError backend (PRD frontend 6). */
export function errorBody(
  code: string,
  status: number,
  extra: Partial<ApiErrorBody> = {},
): ApiErrorBody {
  return {
    status,
    code,
    message: extra.message ?? `Pesan backend untuk ${code}`,
    requestId: extra.requestId ?? 'req-test-1',
    timestamp: '2027-01-05T03:15:00Z',
    ...extra,
  }
}

export function errorResponse(
  code: string,
  status: number,
  extra: Partial<ApiErrorBody> = {},
  headers: Record<string, string> = {},
) {
  return HttpResponse.json(errorBody(code, status, extra), { status, headers })
}

/** Penangan galat untuk metode dan jalur tertentu, misalnya errorHandler('post', '/api/v1/x', ...). */
export function errorHandler(
  method: 'get' | 'post' | 'put' | 'patch' | 'delete',
  path: string,
  code: string,
  status: number,
  extra: Partial<ApiErrorBody> = {},
  headers: Record<string, string> = {},
) {
  return http[method](`${API}${path}`, () => errorResponse(code, status, extra, headers))
}
