import type { AssignmentsApi } from './assignments/AssignmentsApi'
import type { AuditApi } from './audit/AuditApi'
import type { AuthApi } from './auth/AuthApi'
import type { CrewApi } from './crew/CrewApi'
import type { FlightsApi } from './flights/FlightsApi'
import type { PairingsApi } from './pairings/PairingsApi'
import type { PeriodsApi } from './periods/PeriodsApi'
import type { ReferenceApi } from './reference/ReferenceApi'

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
}

export type {
  AssignmentsApi,
  AuditApi,
  AuthApi,
  CrewApi,
  FlightsApi,
  PairingsApi,
  PeriodsApi,
  ReferenceApi,
}
