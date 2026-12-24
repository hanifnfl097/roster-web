import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useApis } from '@/shared/composables/useApis'
import { queryKeys } from '@/shared/query'

/** Laporan beban kerja satu periode (PRD frontend 16); dimatikan selama periode belum dipilih. */
export function useWorkload(periodId: MaybeRefOrGetter<string>) {
  const { reports } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.workload(toValue(periodId))),
    queryFn: () => reports.workload(toValue(periodId)),
    enabled: computed(() => toValue(periodId) !== ''),
  })
}
