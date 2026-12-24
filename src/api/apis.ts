import type { AssignmentsApi } from './assignments/AssignmentsApi'
import type { AuditApi } from './audit/AuditApi'
import type { AuthApi } from './auth/AuthApi'
import type { CrewApi } from './crew/CrewApi'
import type { FlightsApi } from './flights/FlightsApi'
import type { NotificationsApi } from './notifications/NotificationsApi'
import type { PairingsApi } from './pairings/PairingsApi'
import type { PeriodsApi } from './periods/PeriodsApi'
import type { ReferenceApi } from './reference/ReferenceApi'
import type { ScheduleApi } from './schedule/ScheduleApi'

/** Semua antarmuka XApi yang disediakan lewat useApis(). Bertambah per milestone. */
export interface Apis {
  auth: AuthApi
  reference: ReferenceApi
  periods: PeriodsApi
  pairings: PairingsApi
  assignments: AssignmentsApi
  crew: CrewApi
  flights: FlightsApi
  audit: AuditApi
  schedule: ScheduleApi
  notifications: NotificationsApi
}

export type {
  AssignmentsApi,
  AuditApi,
  AuthApi,
  CrewApi,
  FlightsApi,
  NotificationsApi,
  PairingsApi,
  PeriodsApi,
  ReferenceApi,
  ScheduleApi,
}
