import { NETWORK_ERROR, type ApiError, type ApiViolation } from '@/api/errors'

/**
 * Satu tempat yang menentukan cara setiap kode galat backend ditampilkan (PRD frontend 17).
 * Fungsi murni: layar memilih wadah tampilannya, bukan menafsirkan kode sendiri.
 * Teks dari API dipakai apa adanya; teks buatan klien berupa kunci i18n.
 */
export type ErrorPresentation =
  | { kind: 'fields'; fields: Record<string, string>; summary: string | null }
  | { kind: 'inline'; message: string }
  | { kind: 'session' }
  | {
      kind: 'toast'
      message: string | null
      messageKey: string | null
      requestId: string | null
      sticky: boolean
      reload: boolean
    }
  | { kind: 'forbidden'; messageKey: string }
  | { kind: 'not-found' }
  | { kind: 'version-conflict'; currentVersion: number | null }
  | { kind: 'violations'; code: string; message: string; violations: ApiViolation[] }
  | { kind: 'solver-active'; message: string }
  | { kind: 'rate-limited'; messageKey: string; retryAfterSeconds: number | null }
  | { kind: 'unavailable'; messageKey: string; network: boolean; requestId: string | null }

const VIOLATION_CODES = new Set([
  'ASSIGNMENT_REJECTED',
  'PAIRING_INVALID',
  'PERIOD_HAS_ERRORS',
  'SWAP_ILLEGAL',
  'LEAVE_CONFLICTS_WITH_ASSIGNMENTS',
])

function toast(
  error: ApiError,
  options: { messageKey?: string; useApiMessage?: boolean; sticky?: boolean; reload?: boolean },
): ErrorPresentation {
  const apiMessage = options.useApiMessage && error.message ? error.message : null
  return {
    kind: 'toast',
    message: apiMessage,
    messageKey: apiMessage ? null : (options.messageKey ?? 'errors.generic'),
    requestId: error.requestId,
    sticky: options.sticky ?? true,
    reload: options.reload ?? false,
  }
}

function fieldMap(error: ApiError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.details) {
    if (issue.field && issue.issue && !(issue.field in fields)) fields[issue.field] = issue.issue
  }
  return fields
}

export function describeError(error: ApiError): ErrorPresentation {
  switch (error.code) {
    case 'VALIDATION_FAILED':
    case 'DUPLICATE_RESOURCE':
      return { kind: 'fields', fields: fieldMap(error), summary: error.message || null }
    case 'MALFORMED_REQUEST':
      return toast(error, { messageKey: 'errors.malformed' })
    case 'UNAUTHENTICATED':
      return { kind: 'session' }
    case 'INVALID_CREDENTIALS':
    case 'ACCOUNT_LOCKED':
      return { kind: 'inline', message: error.message }
    case 'FORBIDDEN':
      return { kind: 'forbidden', messageKey: 'errors.forbidden' }
    case 'NOT_FOUND':
      return { kind: 'not-found' }
    case 'VERSION_CONFLICT':
      return { kind: 'version-conflict', currentVersion: error.currentVersion }
    case 'PERIOD_NOT_EDITABLE':
    case 'STATE_TRANSITION_INVALID':
      return toast(error, { useApiMessage: true, reload: true })
    case 'SOLVER_RUN_ACTIVE':
      return { kind: 'solver-active', message: error.message }
    case 'IDEMPOTENCY_KEY_REUSED':
      return toast(error, { messageKey: 'errors.idempotencyReused' })
    case 'PRECONDITION_REQUIRED':
      return toast(error, { messageKey: 'errors.generic' })
    case 'RATE_LIMITED':
      return {
        kind: 'rate-limited',
        messageKey: 'errors.rateLimited',
        retryAfterSeconds: error.retryAfterSeconds,
      }
    case 'INTERNAL_ERROR':
      return {
        kind: 'unavailable',
        messageKey: 'errors.server',
        network: false,
        requestId: error.requestId,
      }
    case NETWORK_ERROR:
      return { kind: 'unavailable', messageKey: 'errors.network', network: true, requestId: null }
  }
  if (VIOLATION_CODES.has(error.code)) {
    return {
      kind: 'violations',
      code: error.code,
      message: error.message,
      violations: error.violations,
    }
  }
  if (error.status >= 500) {
    return {
      kind: 'unavailable',
      messageKey: 'errors.server',
      network: false,
      requestId: error.requestId,
    }
  }
  return toast(error, { useApiMessage: true })
}

/** Kebijakan ulang otomatis kueri GET: hanya jaringan dan 5xx, paling banyak dua kali. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false
  const candidate = error as Partial<ApiError> | null
  if (candidate == null || typeof candidate.status !== 'number') return false
  return candidate.status === 0 || candidate.status >= 500
}
