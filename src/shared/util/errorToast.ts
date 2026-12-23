import type { ToastMessageOptions } from 'primevue/toast'
import { ApiError } from '@/api/errors'
import { describeError } from './describeError'

export const TOAST_SUCCESS_LIFE_MS = 4000

export type Translate = (key: string, params?: Record<string, unknown>) => string

/**
 * Toast untuk galat yang tidak punya wadah khusus di layar (PRD frontend 17). Dipakai penangan
 * global dan oleh layar untuk kode yang matriksnya menyebut toast. Null = tidak perlu toast
 * (galat sesi ditangani middleware dan alur sesi).
 */
export function toastForError(error: unknown, t: Translate): ToastMessageOptions | null {
  if (!(error instanceof ApiError)) return { severity: 'error', summary: t('errors.unexpected') }
  const presentation = describeError(error)
  const detail = error.requestId ? t('common.requestId', { id: error.requestId }) : undefined
  switch (presentation.kind) {
    case 'session':
      return null
    case 'toast':
      return {
        severity: 'error',
        summary: presentation.message ?? t(presentation.messageKey ?? 'errors.generic'),
        detail,
      }
    case 'forbidden':
    case 'rate-limited':
    case 'unavailable':
      return { severity: 'error', summary: t(presentation.messageKey), detail }
    case 'not-found':
      return { severity: 'error', summary: t('pages.notFoundBody') }
    default:
      return { severity: 'error', summary: error.message || t('errors.generic'), detail }
  }
}
