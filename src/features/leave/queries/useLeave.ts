import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { LeaveQuery, LeaveRequestCreate } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter, queryKeys } from '@/shared/query'

export function useLeaveList(filters: MaybeRefOrGetter<LeaveQuery>) {
  const { leave } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.leaveRequests(toValue(filters))),
    queryFn: () => leave.list(toValue(filters)),
    placeholderData: keepPreviousData,
  })
}

/** Rincian satu pengajuan; conflicts[] dihitung ulang backend pada data terkini. */
export function useLeaveDetail(id: MaybeRefOrGetter<string | null>) {
  const { leave } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.leaveRequest(toValue(id) ?? '')),
    queryFn: () => leave.get(toValue(id) ?? ''),
    enabled: computed(() => toValue(id) != null),
  })
}

/** Mutasi cuti (PRD frontend 15 dan 17). Layar menampilkan galatnya sendiri. */
export function useLeaveMutations() {
  const { leave } = useApis()
  const client = useQueryClient()
  const changed = () => invalidateAfter(client, 'leaveChanged')
  const decided = () => invalidateAfter(client, 'leaveDecided')

  const create = useMutation({
    mutationFn: (body: LeaveRequestCreate) => leave.create(body),
    meta: { localErrors: true },
    onSuccess: changed,
  })
  const cancel = useMutation({
    mutationFn: (id: string) => leave.cancel(id),
    meta: { localErrors: true },
    onSuccess: changed,
  })
  const approve = useMutation({
    mutationFn: (input: { id: string; version: number; note?: string }) =>
      leave.approve(input.id, input.version, input.note),
    meta: { localErrors: true },
    onSuccess: decided,
  })
  const reject = useMutation({
    mutationFn: (input: { id: string; version: number; note: string }) =>
      leave.reject(input.id, input.version, input.note),
    meta: { localErrors: true },
    onSuccess: decided,
  })
  return { create, cancel, approve, reject, refresh: changed }
}
