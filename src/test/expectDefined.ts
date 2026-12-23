import { expect } from 'vitest'

/** Memastikan nilai ada (gagal dengan pesan jelas), lalu mengembalikannya bertipe non-null. */
export function expectDefined<T>(value: T | null | undefined, what = 'nilai'): T {
  expect(value, `${what} harus ada`).toBeDefined()
  expect(value, `${what} harus ada`).not.toBeNull()
  return value as T
}
