import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { mapFormError } from './formErrors'

function apiError(
  code: string,
  status: number,
  extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {},
) {
  return new ApiError({ code, status, message: `pesan ${code}`, requestId: 'req-1', ...extra })
}

const FIELDS = ['employeeNo', 'fullName'] as const

describe('mapFormError', () => {
  it('puts known field issues on their fields', () => {
    const set = vi.fn()
    const error = apiError('DUPLICATE_RESOURCE', 409, {
      details: [{ field: 'employeeNo', issue: 'Nomor pegawai sudah dipakai' }],
    })
    expect(mapFormError(error, FIELDS, set, 'x')).toEqual({ kind: 'fields' })
    expect(set).toHaveBeenCalledWith('employeeNo', 'Nomor pegawai sudah dipakai')
  })

  it('falls back to a summary when no field is known', () => {
    const set = vi.fn()
    const error = apiError('VALIDATION_FAILED', 400, {
      details: [{ field: 'unknownField', issue: 'salah' }],
    })
    expect(mapFormError(error, FIELDS, set, 'cadangan')).toMatchObject({ kind: 'summary' })
    expect(set).not.toHaveBeenCalled()
  })

  it('opens the conflict dialog on VERSION_CONFLICT', () => {
    expect(mapFormError(apiError('VERSION_CONFLICT', 409), FIELDS, vi.fn(), 'x')).toEqual({
      kind: 'conflict',
    })
  })

  it('keeps PAIRING_INVALID rules from details and violations as sent', () => {
    const violation = {
      code: 'DUTY_TOO_SHORT',
      severity: 'ERROR' as const,
      message: 'Terlalu pendek',
    }
    const outcome = mapFormError(
      apiError('PAIRING_INVALID', 422, {
        details: [{ issue: 'Aturan A dilanggar' }],
        violations: [violation],
      }),
      FIELDS,
      vi.fn(),
      'x',
    )
    expect(outcome).toMatchObject({
      kind: 'violations',
      rules: ['Aturan A dilanggar'],
      violations: [violation],
    })
  })

  it('hands non-API errors to the global handler', () => {
    const error = new Error('boom')
    expect(mapFormError(error, FIELDS, vi.fn(), 'x')).toEqual({ kind: 'other', error })
  })
})
