import type { ToastMessageOptions } from 'primevue/toast'
import { ApiError } from '@/api/errors'
import { describeError } from '@/shared/util/describeError'

export const TOAST_SUCCESS_LIFE_MS = 4000

export interface Notifier {
  add(message: ToastMessageOptions): void
}

type Translate = (key: string, params?: Record<string, unknown>) => string

/**
 * Penangan global untuk galat yang tidak ditangkap layar (PRD frontend 17, tingkat 2).
 * Galat sementara menjadi toast; galat sesi ditangani middleware dan alur sesi.
 */
export function createGlobalErrorHandler(notifier: Notifier, t: Translate) {
  return (error: unknown): void => {
    if (!(error instanceof ApiError)) {
      notifier.add({ severity: 'error', summary: t('errors.unexpected') })
      return
    }
    const presentation = describeError(error)
    const detail = error.requestId ? t('common.requestId', { id: error.requestId }) : undefined
    switch (presentation.kind) {
      case 'session':
        return
      case 'toast':
        notifier.add({
          severity: 'error',
          summary: presentation.message ?? t(presentation.messageKey ?? 'errors.generic'),
          detail,
        })
        return
      case 'forbidden':
      case 'rate-limited':
      case 'unavailable':
        notifier.add({ severity: 'error', summary: t(presentation.messageKey), detail })
        return
      case 'not-found':
        notifier.add({ severity: 'error', summary: t('pages.notFoundBody') })
        return
      default:
        notifier.add({ severity: 'error', summary: error.message || t('errors.generic'), detail })
    }
  }
}
