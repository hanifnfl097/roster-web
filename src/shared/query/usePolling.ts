import { onScopeDispose } from 'vue'

export interface VisibilityLike {
  isVisible(): boolean
  onChange(listener: () => void): () => void
}

export function pageVisibility(doc: Document = document): VisibilityLike {
  return {
    isVisible: () => doc.visibilityState === 'visible',
    onChange(listener) {
      doc.addEventListener('visibilitychange', listener)
      return () => doc.removeEventListener('visibilitychange', listener)
    },
  }
}

/**
 * Polling yang berhenti saat tab tersembunyi dan langsung memeriksa lagi saat tab terlihat
 * (PRD frontend 17). Hanya tiga polling yang diizinkan PRD; pemanggil bertanggung jawab
 * memakainya hanya untuk itu. Berhenti otomatis saat scope komponen dibuang.
 */
export function usePolling(
  task: () => unknown,
  intervalMs: number,
  visibility: VisibilityLike = pageVisibility(),
): { stop: () => void } {
  let timer: ReturnType<typeof setInterval> | null = null

  const start = (): void => {
    if (timer === null) timer = setInterval(() => void task(), intervalMs)
  }
  const pause = (): void => {
    if (timer !== null) clearInterval(timer)
    timer = null
  }
  const unsubscribe = visibility.onChange(() => {
    if (visibility.isVisible()) {
      void task()
      start()
    } else {
      pause()
    }
  })
  if (visibility.isVisible()) start()

  const stop = (): void => {
    pause()
    unsubscribe()
  }
  onScopeDispose(stop)
  return { stop }
}
