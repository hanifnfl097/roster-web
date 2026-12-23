import { useQuery } from '@tanstack/vue-query'
import { MAX_PAGE_SIZE } from '@/api/types'
import { queryKeys } from '@/shared/query'
import { useApis } from './useApis'

const LIST_QUERY = { size: MAX_PAGE_SIZE, sort: 'startDate,desc' } as const

/**
 * Semua periode, terbaru dulu, dalam satu kueri ter-cache. Dipakai pemilih periode, /me (bulan
 * awal), dan peta tujuan notifikasi (bulan dari periodId).
 */
export function usePeriodList() {
  const { periods } = useApis()
  return useQuery({
    queryKey: queryKeys.periods(LIST_QUERY),
    queryFn: () => periods.list({ ...LIST_QUERY }),
    staleTime: 60_000,
  })
}
