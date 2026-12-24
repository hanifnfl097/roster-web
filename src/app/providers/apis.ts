/**
 * Satu-satunya tempat (selain tes) yang mengimpor kelas *ApiImpl (PRD frontend 5).
 */
import type { Apis } from '@/api/apis'
import { AssignmentsApiImpl } from '@/api/assignments/AssignmentsApiImpl'
import { AuditApiImpl } from '@/api/audit/AuditApiImpl'
import { AuthApiImpl } from '@/api/auth/AuthApiImpl'
import type { ApiClient } from '@/api/client'
import { CrewApiImpl } from '@/api/crew/CrewApiImpl'
import { FlightsApiImpl } from '@/api/flights/FlightsApiImpl'
import { LeaveApiImpl } from '@/api/leave/LeaveApiImpl'
import { NotificationsApiImpl } from '@/api/notifications/NotificationsApiImpl'
import { PairingsApiImpl } from '@/api/pairings/PairingsApiImpl'
import { PeriodsApiImpl } from '@/api/periods/PeriodsApiImpl'
import { ReferenceApiImpl } from '@/api/reference/ReferenceApiImpl'
import { ScheduleApiImpl } from '@/api/schedule/ScheduleApiImpl'
import { SolverApiImpl } from '@/api/solver/SolverApiImpl'
import { ReportsApiImpl } from '@/api/reports/ReportsApiImpl'
import { UsersApiImpl } from '@/api/users/UsersApiImpl'
import { SwapsApiImpl } from '@/api/swaps/SwapsApiImpl'

export function createApis(client: ApiClient): Apis {
  return {
    auth: new AuthApiImpl(client),
    reference: new ReferenceApiImpl(client),
    periods: new PeriodsApiImpl(client),
    pairings: new PairingsApiImpl(client),
    assignments: new AssignmentsApiImpl(client),
    crew: new CrewApiImpl(client),
    flights: new FlightsApiImpl(client),
    audit: new AuditApiImpl(client),
    schedule: new ScheduleApiImpl(client),
    notifications: new NotificationsApiImpl(client),
    leave: new LeaveApiImpl(client),
    swaps: new SwapsApiImpl(client),
    solver: new SolverApiImpl(client),
    users: new UsersApiImpl(client),
    reports: new ReportsApiImpl(client),
  }
}
