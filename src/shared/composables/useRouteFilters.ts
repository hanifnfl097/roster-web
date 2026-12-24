import { computed, type WritableComputedRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

type QueryValue = string | number | boolean | null | undefined

/**
 * Filter daftar yang disimpan di query rute (PRD frontend 8): tautan dapat dibagikan dan tombol
 * kembali memulihkan filter. Mengubah filter mengembalikan halaman ke 0.
 */
export function useRouteFilters() {
  const route = useRoute()
  const router = useRouter()

  function get(name: string): string | null {
    const value = route.query[name]
    return typeof value === 'string' && value.length > 0 ? value : null
  }

  function patch(values: Record<string, QueryValue>): void {
    const next = Object.fromEntries(
      Object.entries({ ...route.query, ...values })
        .filter(([, value]) => value != null && value !== '' && value !== false)
        .map(([key, value]) => [key, String(value)]),
    )
    void router.replace({ query: next })
  }

  /**
   * Satu filter teks. Nilai di luar `allowed` (bila diberikan) atau tidak cocok `pattern` dibaca
   * sebagai `fallback`; menyetel `fallback` menghapus parameter dari URL.
   */
  function param(
    name: string,
    options: { fallback?: string; allowed?: readonly string[]; pattern?: RegExp } = {},
  ): WritableComputedRef<string> {
    const fallback = options.fallback ?? ''
    return computed({
      get: () => {
        const value = get(name)
        if (value === null) return fallback
        if (options.allowed && !options.allowed.includes(value)) return fallback
        if (options.pattern && !options.pattern.test(value)) return fallback
        return value
      },
      set: (value) => patch({ [name]: value === fallback ? null : value, page: null }),
    })
  }

  const page = computed(() => {
    const raw = Number(route.query.page)
    return Number.isInteger(raw) && raw >= 0 ? raw : 0
  })

  function setPage(next: number): void {
    patch({ page: next || null })
  }

  return { get, patch, param, page, setPage }
}
