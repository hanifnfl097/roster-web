import type { AssignmentsApi } from './assignments/AssignmentsApi'
import type { AuditApi } from './audit/AuditApi'
import type { AuthApi } from './auth/AuthApi'
import type { CrewApi } from './crew/CrewApi'
import type { FlightsApi } from './flights/FlightsApi'
import type { NotificationsApi } from './notifications/NotificationsApi'
import type { PairingsApi } from './pairings/PairingsApi'
import type { PeriodsApi } from './periods/PeriodsApi'
import type { ReferenceApi } from './reference/ReferenceApi'
import type { ReportsApi } from './reports/ReportsApi'
import type { UsersApi } from './users/UsersApi'
import type { LeaveApi } from './leave/LeaveApi'
import type { ScheduleApi } from './schedule/ScheduleApi'
import type { SolverApi } from './solver/SolverApi'
import type { SwapsApi } from './swaps/SwapsApi'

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
  leave: LeaveApi
  swaps: SwapsApi
  solver: SolverApi
  users: UsersApi
  reports: ReportsApi
}

export type {
  AssignmentsApi,
  AuditApi,
  AuthApi,
  CrewApi,
  FlightsApi,
  LeaveApi,
  NotificationsApi,
  PairingsApi,
  PeriodsApi,
  ReferenceApi,
  ReportsApi,
  ScheduleApi,
  SolverApi,
  SwapsApi,
  UsersApi,
}
