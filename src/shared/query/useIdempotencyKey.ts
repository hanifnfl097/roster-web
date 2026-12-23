import { ApiError } from '@/api/errors'

/**
 * Satu Idempotency-Key per niat pengguna (PRD frontend 17). Kunci dibuat saat niat dimulai
 * (dialog dibuka), dipakai ulang bila percobaan gagal karena jaringan atau 5xx dengan isian
 * yang sama, dan diganti saat isian berubah, setelah sukses, atau setelah galat 4xx.
 */
export interface IdempotencyKey {
  /** Kunci untuk isian ini; isian berbeda dari percobaan sebelumnya memberi kunci baru. */
  keyFor(input: unknown): string
  /** Dipanggil setelah percobaan selesai; menentukan apakah kunci boleh dipakai ulang. */
  settle(error?: unknown): void
  /** Memulai niat baru (dialog dibuka lagi). */
  reset(): void
}

export function useIdempotencyKey(
  newKey: () => string = () => crypto.randomUUID(),
): IdempotencyKey {
  let key = newKey()
  let fingerprint: string | null = null

  return {
    keyFor(input) {
      const next = JSON.stringify(input ?? null)
      if (fingerprint !== null && fingerprint !== next) key = newKey()
      fingerprint = next
      return key
    },
    settle(error) {
      const retryable = error instanceof ApiError && (error.isNetwork || error.isServer)
      if (!retryable) {
        key = newKey()
        fingerprint = null
      }
    },
    reset() {
      key = newKey()
      fingerprint = null
    },
  }
}
