import { ApiError, type ApiViolation } from '@/api/errors'
import { describeError } from './describeError'

/**
 * Hasil memetakan galat API ke formulir data master (PRD frontend 13):
 * - `fields`: setiap `details[].field` yang dikenal sudah dipasang ke kolomnya;
 * - `summary`: galat tanpa kolom yang dikenal, tampil di atas formulir;
 * - `conflict`: 409 VERSION_CONFLICT, formulir membuka VersionConflictDialog;
 * - `violations`: 422 seperti PAIRING_INVALID, dengan daftar aturan dan pelanggaran apa adanya;
 * - `other`: galat lain (sesi, jaringan, akses), diteruskan ke penanganan global.
 */
export type FormErrorOutcome =
  | { kind: 'fields' }
  | { kind: 'summary'; message: string }
  | { kind: 'conflict' }
  | { kind: 'violations'; message: string; rules: string[]; violations: ApiViolation[] }
  | { kind: 'other'; error: unknown }

export function mapFormError<F extends string>(
  error: unknown,
  fields: readonly F[],
  setFieldError: (field: F, message: string) => void,
  fallback: string,
): FormErrorOutcome {
  if (!(error instanceof ApiError)) return { kind: 'other', error }
  const presentation = describeError(error)
  switch (presentation.kind) {
    case 'version-conflict':
      return { kind: 'conflict' }
    case 'violations':
      return {
        kind: 'violations',
        message: presentation.message,
        rules: error.details.map((d) => d.issue).filter((issue): issue is string => Boolean(issue)),
        violations: presentation.violations,
      }
    case 'fields': {
      let mapped = false
      for (const [field, issue] of Object.entries(presentation.fields)) {
        const known = fields.find((name) => name === field)
        if (known) {
          setFieldError(known, issue)
          mapped = true
        }
      }
      if (mapped) return { kind: 'fields' }
      return { kind: 'summary', message: presentation.summary ?? fallback }
    }
    case 'inline':
      return { kind: 'summary', message: presentation.message }
    default:
      return { kind: 'other', error }
  }
}
