import type { ToastMessageOptions } from 'primevue/toast'
import { toastForError, type Translate } from '@/shared/util/errorToast'

export { TOAST_SUCCESS_LIFE_MS } from '@/shared/util/errorToast'

export interface Notifier {
  add(message: ToastMessageOptions): void
}

/**
 * Penangan global untuk galat yang tidak ditangkap layar (PRD frontend 17, tingkat 2).
 * Galat sementara menjadi toast; galat sesi ditangani middleware dan alur sesi.
 */
export function createGlobalErrorHandler(notifier: Notifier, t: Translate) {
  return (error: unknown): void => {
    const message = toastForError(error, t)
    if (message) notifier.add(message)
  }
}
