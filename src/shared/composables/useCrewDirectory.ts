import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { CrewMemberResponse } from '@/api/types'
import { fetchAllPages, queryKeys } from '@/shared/query'
import { useApis } from './useApis'

/**
 * Kru aktif dalam satu kueri ter-cache (kunci sama dengan Papan kru roster). Dipakai roster,
 * daftar cuti, dan usulan solver untuk menampilkan nama dari crewMemberId. Hanya SCHEDULER dan
 * ADMIN yang boleh membaca daftar kru (kontrak).
 */
export function useActiveCrew(enabled: MaybeRefOrGetter<boolean> = true) {
  const { crew } = useApis()
  return useQuery({
    queryKey: queryKeys.crew({ status: 'ACTIVE' }),
    queryFn: () => fetchAllPages((page, size) => crew.list({ status: 'ACTIVE', page, size })),
    enabled: computed(() => toValue(enabled)),
    staleTime: 60_000,
  })
}

/** Peta id kru ke data kru untuk label "AD-1003 Rina Kusuma". */
export function useCrewDirectory(enabled: MaybeRefOrGetter<boolean> = true) {
  const query = useActiveCrew(enabled)
  const byId = computed(
    () => new Map((query.data.value ?? []).map((c) => [c.id ?? '', c] as const)),
  )
  return { query, byId, label: (id: string | null | undefined) => crewLabel(byId.value, id) }
}

/** "AD-1003 Rina Kusuma", atau null bila kru tidak ada di cache (pemanggil memakai cadangan). */
export function crewLabel(
  byId: ReadonlyMap<string, CrewMemberResponse>,
  id: string | null | undefined,
): string | null {
  const found = id ? byId.get(id) : undefined
  return found ? `${found.employeeNo ?? ''} ${found.fullName ?? ''}`.trim() : null
}
