import { keepPreviousData, useMutation, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useApis } from '@/shared/composables/useApis'
import { queryKeys } from '@/shared/query'
import { downloadBlob } from '@/shared/util/downloadBlob'
import { monthRange } from '@/shared/util/time'

/** Jadwal kru untuk satu bulan YYYY-MM; dimatikan selama bulan belum diketahui. */
export function useMySchedule(month: MaybeRefOrGetter<string | null>) {
  const { schedule } = useApis()
  const range = computed(() => {
    const value = toValue(month)
    return value ? monthRange(value) : null
  })
  return useQuery({
    queryKey: computed(() => queryKeys.schedule(range.value ?? {})),
    queryFn: () => schedule.mySchedule(range.value ?? {}),
    enabled: computed(() => range.value !== null),
    placeholderData: keepPreviousData,
  })
}

export function useMyLimits(asOf: MaybeRefOrGetter<string | null>) {
  const { schedule } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.limits(toValue(asOf) ?? '')),
    queryFn: () => schedule.myLimits(toValue(asOf) ?? undefined),
    enabled: computed(() => toValue(asOf) !== null),
    placeholderData: keepPreviousData,
  })
}

/** Unduhan iCal bulan terlihat sebagai Blob lewat klien API (header Bearer; PRD frontend 16). */
export function useDownloadCalendar() {
  const { schedule } = useApis()
  return useMutation({
    meta: { localErrors: true },
    mutationFn: async (month: string) => {
      const blob = await schedule.myCalendarFile(monthRange(month))
      downloadBlob(blob, `jadwal-${month}.ics`)
    },
  })
}
