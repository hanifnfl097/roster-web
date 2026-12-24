import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { LegRequest, PairingRequest } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { fetchAllPages, invalidateAfter, queryKeys } from '@/shared/query'

/** Penerbangan yang belum masuk pairing, untuk panel kiri penyusun leg (PRD frontend 13). */
export function useFreeFlights(
  periodId: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  const { flights } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.flights(toValue(periodId), { unassigned: true })),
    queryFn: () =>
      fetchAllPages((page, size) =>
        flights.list({
          periodId: toValue(periodId),
          unassigned: true,
          page,
          size,
          sort: 'schedDeparture,asc',
        }),
      ),
    enabled: computed(() => toValue(enabled)),
  })
}

/** Buat, ubah leg, dan hapus pairing; galat ditangani dialognya (meta.localErrors). */
export function usePairingMutations() {
  const { pairings } = useApis()
  const client = useQueryClient()
  const meta = { localErrors: true }
  const onSuccess = () => invalidateAfter(client, 'pairingChanged')
  return {
    create: useMutation({
      mutationFn: (body: PairingRequest) => pairings.create(body),
      onSuccess,
      meta,
    }),
    replaceLegs: useMutation({
      mutationFn: (v: { id: string; version: number; legs: LegRequest[] }) =>
        pairings.replaceLegs(v.id, v.version, v.legs),
      onSuccess,
      meta,
    }),
    remove: useMutation({
      mutationFn: (v: { id: string; version: number }) => pairings.remove(v.id, v.version),
      onSuccess,
      meta,
    }),
  }
}
