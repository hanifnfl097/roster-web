import type { Role } from '@/shared/util/permissions'
import type { FeatureFlags, FeatureKey } from './featureFlags'

export interface MenuItem {
  routeName: string
  labelKey: string
  icon: string
  feature: FeatureKey
}

const item = (
  routeName: string,
  labelKey: string,
  icon: string,
  feature: FeatureKey,
): MenuItem => ({
  routeName,
  labelKey,
  icon,
  feature,
})

const ROSTER = item('roster', 'nav.roster', 'pi pi-calendar', 'roster')
const PERIODS = item('periods', 'nav.periods', 'pi pi-list', 'periods')
const CREW = item('crew', 'nav.crew', 'pi pi-users', 'crew')
const FLIGHTS = item('flights', 'nav.flights', 'pi pi-send', 'flights')
const REFERENCE = item('reference', 'nav.reference', 'pi pi-book', 'reference')
const AUDIT = item('audit', 'nav.audit', 'pi pi-history', 'audit')
const REPORTS = item('reports-workload', 'nav.reports', 'pi pi-chart-bar', 'reports')

/** Urutan menu per peran persis PRD frontend 8. */
export const MENU_BY_ROLE: Readonly<Record<Role, readonly MenuItem[]>> = {
  SCHEDULER: [
    ROSTER,
    PERIODS,
    item('leave', 'nav.leave', 'pi pi-briefcase', 'leave'),
    item('swaps', 'nav.swaps', 'pi pi-sync', 'swaps'),
    CREW,
    FLIGHTS,
    REFERENCE,
    AUDIT,
    REPORTS,
  ],
  ADMIN: [
    ROSTER,
    PERIODS,
    CREW,
    FLIGHTS,
    REFERENCE,
    item('users', 'nav.users', 'pi pi-id-card', 'users'),
    AUDIT,
    REPORTS,
  ],
  CREW: [
    item('me', 'nav.mySchedule', 'pi pi-calendar', 'mySchedule'),
    item('me-leave', 'nav.myLeave', 'pi pi-briefcase', 'myLeave'),
    item('me-swaps', 'nav.mySwaps', 'pi pi-sync', 'mySwaps'),
  ],
}

/** Menu yang tidak berlaku untuk peran atau belum selesai tidak dirender, bukan dinonaktifkan. */
export function menuFor(role: Role | null, flags: FeatureFlags): MenuItem[] {
  if (!role) return []
  return MENU_BY_ROLE[role].filter((entry) => flags[entry.feature])
}
