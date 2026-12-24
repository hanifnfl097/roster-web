import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { SolverAcceptRequest, SolverRunRequest, SolverRunResponse } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter, queryKeys } from '@/shared/query'
import { now } from '@/shared/util/clock'
import { isActiveRun, solverPollInterval } from '../model/solverModel'

/** Riwayat run periode (terbaru dulu). */
export function useSolverHistory(periodId: MaybeRefOrGetter<string>) {
  const { solver } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.solverRuns(toValue(periodId))),
    queryFn: () => solver.history(toValue(periodId)),
  })
}

/**
 * Satu run dengan polling selama QUEUED atau RUNNING (PRD frontend 16 dan 17): interval dari
 * solverPollInterval, tidak berjalan saat tab tersembunyi, dan menarik sekali saat tab terlihat
 * lagi. Polling berhenti pada status akhir dan saat komponen dilepas.
 */
export function useSolverRun(runId: MaybeRefOrGetter<string | null>) {
  const { solver } = useApis()
  let fingerprint = ''
  let changedAt = now().getTime()
  const track = (run: SolverRunResponse | undefined): number => {
    const next = `${run?.id ?? ''}|${run?.status ?? ''}|${run?.version ?? ''}`
    if (next !== fingerprint) {
      fingerprint = next
      changedAt = now().getTime()
    }
    return now().getTime() - changedAt
  }
  return useQuery({
    queryKey: computed(() => queryKeys.solverRun(toValue(runId) ?? '')),
    queryFn: () => solver.get(toValue(runId) ?? ''),
    enabled: computed(() => toValue(runId) != null),
    staleTime: 0,
    refetchInterval: (query) =>
      solverPollInterval(query.state.data?.status, track(query.state.data)),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: (query) => isActiveRun(query.state.data?.status),
  })
}

export function useSolverSuggestions(runId: MaybeRefOrGetter<string | null>) {
  const { solver } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.solverSuggestions(toValue(runId) ?? '')),
    queryFn: () => solver.suggestions(toValue(runId) ?? ''),
    enabled: computed(() => toValue(runId) != null),
    staleTime: 60_000,
  })
}

/** Mutasi solver. Layar menampilkan galatnya sendiri (SOLVER_RUN_ACTIVE, PERIOD_NOT_EDITABLE). */
export function useSolverMutations() {
  const { solver } = useApis()
  const client = useQueryClient()

  const start = useMutation({
    mutationFn: (input: { periodId: string; body: SolverRunRequest; idempotencyKey: string }) =>
      solver.start(input.periodId, input.body, input.idempotencyKey),
    meta: { localErrors: true },
    onSuccess: () => invalidateAfter(client, 'solverRunChanged'),
  })
  const cancel = useMutation({
    mutationFn: (runId: string) => solver.cancel(runId),
    meta: { localErrors: true },
    onSuccess: () => invalidateAfter(client, 'solverRunChanged'),
  })
  const accept = useMutation({
    mutationFn: (input: { runId: string; body: SolverAcceptRequest }) =>
      solver.accept(input.runId, input.body),
    meta: { localErrors: true },
    onSuccess: () => invalidateAfter(client, 'solverAccepted'),
  })
  return { start, cancel, accept }
}

/** Periode yang sedang disusun; status DRAFT menentukan boleh menjalankan dan menerima. */
export function useSolverPeriod(periodId: MaybeRefOrGetter<string>) {
  const { periods } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.period(toValue(periodId))),
    queryFn: () => periods.get(toValue(periodId)),
  })
}
