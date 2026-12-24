import { computed, type ComputedRef } from 'vue'
import { useSessionStore } from '@/shared/session'
import { can, type Actor, type Capability, type Role } from '@/shared/util/permissions'

/** Komponen bertanya "bolehkah publishPeriod?", bukan "apakah saya SCHEDULER?". */
export function usePermissions(): {
  role: ComputedRef<Role | null>
  actor: ComputedRef<Actor>
  can: (capability: Capability) => boolean
} {
  const store = useSessionStore()
  const role = computed(() => store.role)
  const actor = computed<Actor>(() => ({
    role: store.role,
    crewMemberId: store.user?.crewMemberId ?? null,
  }))
  return { role, actor, can: (capability) => can(role.value, capability) }
}
