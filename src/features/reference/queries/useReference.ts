import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { AircraftTypeRequest, AirportRequest, ComplementItem, PageQuery } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter, queryKeys } from '@/shared/query'

export function useAirportPage(filters: MaybeRefOrGetter<PageQuery & { q?: string }>) {
  const { reference } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.airports({ page: toValue(filters) })),
    queryFn: () => reference.airports(toValue(filters)),
    placeholderData: keepPreviousData,
  })
}

export function useAircraftTypePage(filters: MaybeRefOrGetter<PageQuery>) {
  const { reference } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.aircraftTypes({ page: toValue(filters) })),
    queryFn: () => reference.aircraftTypes(toValue(filters)),
    placeholderData: keepPreviousData,
  })
}

/** Mutasi referensi (khusus ADMIN); galat ditangani formulir (meta.localErrors). */
export function useReferenceMutations() {
  const { reference } = useApis()
  const client = useQueryClient()
  const meta = { localErrors: true }
  const onSuccess = () => invalidateAfter(client, 'referenceChanged')
  return {
    createAirport: useMutation({
      mutationFn: (body: AirportRequest) => reference.createAirport(body),
      onSuccess,
      meta,
    }),
    updateAirport: useMutation({
      mutationFn: (v: { id: string; version: number; body: AirportRequest }) =>
        reference.updateAirport(v.id, v.version, v.body),
      onSuccess,
      meta,
    }),
    createAircraftType: useMutation({
      mutationFn: (body: AircraftTypeRequest) => reference.createAircraftType(body),
      onSuccess,
      meta,
    }),
    updateAircraftType: useMutation({
      mutationFn: (v: { id: string; version: number; body: AircraftTypeRequest }) =>
        reference.updateAircraftType(v.id, v.version, v.body),
      onSuccess,
      meta,
    }),
    setComplements: useMutation({
      mutationFn: (v: { id: string; version: number; complements: ComplementItem[] }) =>
        reference.setComplements(v.id, v.version, v.complements),
      onSuccess,
      meta,
    }),
  }
}
