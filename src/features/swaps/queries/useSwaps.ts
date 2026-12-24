import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { SwapQuery, SwapRequestCreate } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { fetchAllPages, invalidateAfter, queryKeys } from '@/shared/query'

export function useSwapList(filters: MaybeRefOrGetter<SwapQuery>) {
  const { swaps } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.swapRequests(toValue(filters))),
    queryFn: () => swaps.list(toValue(filters)),
    placeholderData: keepPreviousData,
  })
}

/** Semua permintaan milik kru (masuk dan keluar), dibagi ke dua tab di klien. */
export function useMySwaps() {
  const { swaps } = useApis()
  return useQuery({
    queryKey: queryKeys.swapRequests({ mine: true }),
    queryFn: () =>
      fetchAllPages((page, size) => swaps.list({ page, size, sort: 'createdAt,desc' })),
  })
}

export function useSwapDetail(id: MaybeRefOrGetter<string | null>) {
  const { swaps } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.swapRequest(toValue(id) ?? '')),
    queryFn: () => swaps.get(toValue(id) ?? ''),
    enabled: computed(() => toValue(id) != null),
  })
}

/** Rekan seposisi dan penugasan mereka (kontrak v1.1.0); hanya saat dialog meminta. */
export function useSwapOptions(assignmentId: MaybeRefOrGetter<string | null>) {
  const { swaps } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.swapOptions(toValue(assignmentId) ?? '')),
    queryFn: () => swaps.options(toValue(assignmentId) ?? ''),
    enabled: computed(() => toValue(assignmentId) != null),
  })
}

type Versioned = { id: string; version: number }

/** Mutasi tukar jadwal (PRD frontend 15 dan 17). Layar menampilkan galatnya sendiri. */
export function useSwapMutations() {
  const { swaps } = useApis()
  const client = useQueryClient()
  const changed = () => invalidateAfter(client, 'swapChanged')
  const approved = () => invalidateAfter(client, 'swapApproved')

  const create = useMutation({
    mutationFn: (input: { body: SwapRequestCreate; idempotencyKey: string }) =>
      swaps.create(input.body, input.idempotencyKey),
    meta: { localErrors: true },
    onSuccess: changed,
  })
  const accept = useMutation({
    mutationFn: (input: Versioned) => swaps.accept(input.id, input.version),
    meta: { localErrors: true },
    onSuccess: changed,
  })
  const decline = useMutation({
    mutationFn: (input: Versioned) => swaps.decline(input.id, input.version),
    meta: { localErrors: true },
    onSuccess: changed,
  })
  const cancel = useMutation({
    mutationFn: (input: Versioned) => swaps.cancel(input.id, input.version),
    meta: { localErrors: true },
    onSuccess: changed,
  })
  const approve = useMutation({
    mutationFn: (input: Versioned & { note?: string }) =>
      swaps.approve(input.id, input.version, input.note),
    meta: { localErrors: true },
    onSuccess: approved,
  })
  const reject = useMutation({
    mutationFn: (input: Versioned & { note: string }) =>
      swaps.reject(input.id, input.version, input.note),
    meta: { localErrors: true },
    onSuccess: changed,
  })
  return { create, accept, decline, cancel, approve, reject, refresh: changed }
}
