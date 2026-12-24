import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { AuditQuery } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { queryKeys } from '@/shared/query'

/** Daftar kejadian audit, terbaru dulu (PRD frontend 16). Hanya baca; tidak ada mutasi. */
export function useAuditList(query: MaybeRefOrGetter<AuditQuery>) {
  const { audit } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.audit(toValue(query))),
    queryFn: () => audit.list(toValue(query)),
    placeholderData: keepPreviousData,
  })
}

/** Satu kejadian lengkap dengan before dan after; kejadian audit tidak pernah berubah. */
export function useAuditEvent(id: MaybeRefOrGetter<string>) {
  const { audit } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.auditEvent(toValue(id))),
    queryFn: () => audit.get(toValue(id)),
    staleTime: Infinity,
  })
}
