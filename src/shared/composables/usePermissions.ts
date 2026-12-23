import { computed, type ComputedRef } from 'vue'
import { useSessionStore } from '@/shared/session'
import { can, type Capability, type Role } from '@/shared/util/permissions'

/** Komponen bertanya "bolehkah publishPeriod?", bukan "apakah saya SCHEDULER?". */
export function usePermissions(): {
  role: ComputedRef<Role | null>
  can: (capability: Capability) => boolean
} {
  const store = useSessionStore()
  const role = computed(() => store.role)
  return { role, can: (capability) => can(role.value, capability) }
}
