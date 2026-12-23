import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { TOAST_SUCCESS_LIFE_MS, toastForError } from '@/shared/util/errorToast'

/** Toast sukses dan toast galat dengan aturan yang sama dengan penangan global. */
export function useNotify(): {
  success: (summary: string, detail?: string) => void
  error: (error: unknown) => void
} {
  const toast = useToast()
  const { t } = useI18n()
  return {
    success(summary, detail) {
      toast.add({ severity: 'success', summary, detail, life: TOAST_SUCCESS_LIFE_MS })
    },
    error(error) {
      const message = toastForError(error, t)
      if (message) toast.add(message)
    },
  }
}
