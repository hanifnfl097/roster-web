import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { FlightQuery, FlightRequest, FlightUpdateRequest } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter, queryKeys } from '@/shared/query'

export function useFlightList(filters: MaybeRefOrGetter<FlightQuery & { periodId?: string }>) {
  const { flights } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.flights(toValue(filters).periodId ?? '', toValue(filters))),
    queryFn: () => flights.list(toValue(filters)),
    enabled: computed(() => Boolean(toValue(filters).periodId)),
    placeholderData: keepPreviousData,
  })
}

/** Mutasi penerbangan; galat ditangani formulir atau dialog konfirmasi (meta.localErrors). */
export function useFlightMutations() {
  const { flights } = useApis()
  const client = useQueryClient()
  const meta = { localErrors: true }
  const onSuccess = () => invalidateAfter(client, 'flightChanged')
  return {
    create: useMutation({
      mutationFn: (body: FlightRequest) => flights.create(body),
      onSuccess,
      meta,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; version: number; body: FlightUpdateRequest }) =>
        flights.update(v.id, v.version, v.body),
      onSuccess,
      meta,
    }),
    remove: useMutation({
      mutationFn: (v: { id: string; version: number }) => flights.remove(v.id, v.version),
      onSuccess,
      meta,
    }),
  }
}
