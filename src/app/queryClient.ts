import { MutationCache, QueryClient } from '@tanstack/vue-query'
import { shouldRetryQuery } from '@/shared/util/describeError'

/**
 * Data server hanya lewat TanStack Query. GET diulang dua kali untuk jaringan dan 5xx;
 * 4xx tidak diulang; mutasi tidak pernah diulang otomatis (PRD frontend 17).
 * Mutasi yang menangani galatnya sendiri memasang meta.localErrors = true.
 */
export function createAppQueryClient(
  onUnhandledMutationError: (error: unknown) => void,
): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetryQuery,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        refetchOnWindowFocus: false,
        staleTime: 15_000,
      },
      mutations: { retry: false },
    },
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.localErrors !== true) onUnhandledMutationError(error)
      },
    }),
  })
}
