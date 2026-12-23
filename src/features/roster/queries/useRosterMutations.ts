import { useMutation, useQueryClient } from '@tanstack/vue-query'
import type { AssignmentRequest } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter } from '@/shared/query'

/**
 * Mutasi roster (PRD frontend 12 dan 17). Semua memasang meta.localErrors: layar yang
 * memanggilnya menampilkan galat menurut matriks. Invalidasi lewat tabel tunggal.
 */
export function useAssignmentMutations() {
  const { assignments } = useApis()
  const client = useQueryClient()
  const afterChange = () => invalidateAfter(client, 'assignmentChanged')

  const validate = useMutation({
    mutationFn: (body: AssignmentRequest) => assignments.validate(body),
    meta: { localErrors: true },
  })
  const create = useMutation({
    mutationFn: (input: { body: AssignmentRequest; idempotencyKey: string }) =>
      assignments.create(input.body, input.idempotencyKey),
    meta: { localErrors: true },
    onSuccess: afterChange,
  })
  const replace = useMutation({
    mutationFn: (input: {
      id: string
      version: number
      crewMemberId: string
      changeReason?: string
    }) =>
      assignments.replace(input.id, input.version, {
        crewMemberId: input.crewMemberId,
        changeReason: input.changeReason ?? null,
      }),
    meta: { localErrors: true },
    onSuccess: afterChange,
  })
  const remove = useMutation({
    mutationFn: (input: { id: string; version: number; changeReason?: string }) =>
      assignments.remove(input.id, input.version, input.changeReason),
    meta: { localErrors: true },
    onSuccess: afterChange,
  })
  return { validate, create, replace, remove }
}

export function usePeriodActions() {
  const { periods } = useApis()
  const client = useQueryClient()
  const afterChange = () => invalidateAfter(client, 'periodStatusChanged')

  const publish = useMutation({
    mutationFn: (input: { id: string; version: number; idempotencyKey: string }) =>
      periods.publish(input.id, input.version, input.idempotencyKey),
    meta: { localErrors: true },
    onSuccess: afterChange,
  })
  const reopen = useMutation({
    mutationFn: (input: { id: string; version: number; reason: string }) =>
      periods.reopen(input.id, input.version, input.reason),
    meta: { localErrors: true },
    onSuccess: afterChange,
  })
  const archive = useMutation({
    mutationFn: (input: { id: string; version: number }) =>
      periods.archive(input.id, input.version),
    meta: { localErrors: true },
    onSuccess: afterChange,
  })
  return { publish, reopen, archive }
}

/** Memuat ulang semua data periode (dipakai setelah galat yang menuntut muat ulang). */
export function usePeriodReload(): () => Promise<void> {
  const client = useQueryClient()
  return () => invalidateAfter(client, 'periodReloaded')
}
