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
import { PairingsApiImpl } from '@/api/pairings/PairingsApiImpl'
import { PeriodsApiImpl } from '@/api/periods/PeriodsApiImpl'
import { ReferenceApiImpl } from '@/api/reference/ReferenceApiImpl'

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
  }
}
