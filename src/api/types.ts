/**
 * Alias tipe kontrak. Komponen mengimpor alias ini, tidak mengimpor generated/ langsung.
 */
import type { components, paths } from './generated/schema'

type Schemas = components['schemas']

/** Parameter query satu operasi GET, langsung dari kontrak (tanpa header). */
export type QueryOf<P extends keyof paths> = paths[P] extends {
  get: { parameters: { query?: infer Q } }
}
  ? NonNullable<Q>
  : never

export type Role = NonNullable<Schemas['MeResponse']['role']>
export type MeResponse = Schemas['MeResponse']
export type LoginRequest = Schemas['LoginRequest']
export type TokenResponse = Schemas['TokenResponse']

export type AirportResponse = Schemas['AirportResponse']
export type AirportRequest = Schemas['AirportRequest']
export type AirportPage = Schemas['PageResponseAirportResponse']
export type AircraftTypeResponse = Schemas['AircraftTypeResponse']
export type AircraftTypeRequest = Schemas['AircraftTypeRequest']
export type AircraftTypePage = Schemas['PageResponseAircraftTypeResponse']
export type ComplementItem = Schemas['ComplementItem']

export type PeriodResponse = Schemas['PeriodResponse']
export type PeriodRequest = Schemas['PeriodRequest']
export type PeriodPage = Schemas['PageResponsePeriodResponse']
export type PeriodStatus = NonNullable<PeriodResponse['status']>
export type PeriodSummary = Schemas['PeriodSummaryResponse']
export type PeriodViolations = Schemas['PeriodViolationsResponse']
export type PeriodQuery = QueryOf<'/api/v1/roster-periods'>
export type ViolationQuery = QueryOf<'/api/v1/roster-periods/{id}/violations'>

export type PairingResponse = Schemas['PairingResponse']
export type PairingPage = Schemas['PageResponsePairingResponse']
export type PairingDetail = Schemas['PairingDetailResponse']
export type PairingQuery = QueryOf<'/api/v1/pairings'>
export type AssignedCrew = Schemas['AssignedCrew']
export type DutyView = Schemas['DutyView']
export type LegDetail = Schemas['LegDetail']
export type Candidate = Schemas['CandidateResponse']

export type AssignmentResponse = Schemas['AssignmentResponse']
export type AssignmentPage = Schemas['PageResponseAssignmentResponse']
export type AssignmentRequest = Schemas['AssignmentRequest']
export type AssignmentUpdateRequest = Schemas['AssignmentUpdateRequest']
export type AssignmentQuery = QueryOf<'/api/v1/assignments'>
export type ValidationResult = Schemas['ValidationResult']
export type Position = NonNullable<AssignmentResponse['position']>

export type CrewMemberResponse = Schemas['CrewMemberResponse']
export type CrewPage = Schemas['PageResponseCrewMemberResponse']
export type CrewQuery = QueryOf<'/api/v1/crew-members'>
export type AbsenceResponse = Schemas['AbsenceResponse']
export type AbsenceType = NonNullable<AbsenceResponse['type']>
export type CrewMemberRequest = Schemas['CrewMemberRequest']
export type RoleGroup = NonNullable<CrewMemberResponse['roleGroup']>
export type CrewStatus = NonNullable<CrewMemberResponse['status']>
export type QualificationResponse = Schemas['QualificationResponse']
export type QualificationRequest = Schemas['QualificationRequest']
export type CredentialResponse = Schemas['CredentialResponse']
export type CredentialRequest = Schemas['CredentialRequest']
export type CredentialType = NonNullable<CredentialResponse['type']>
export type AbsenceRequest = Schemas['AbsenceRequest']

export type FlightResponse = Schemas['FlightResponse']
export type FlightPage = Schemas['PageResponseFlightResponse']
export type FlightQuery = QueryOf<'/api/v1/flights'>
export type FlightRequest = Schemas['FlightRequest']
export type FlightUpdateRequest = Schemas['FlightUpdateRequest']
export type FlightStatus = NonNullable<FlightResponse['status']>
export type PairingRequest = Schemas['PairingRequest']
export type LegRequest = Schemas['LegRequest']

export type UserResponse = Schemas['UserResponse']
export type UserPage = Schemas['PageResponseUserResponse']
export type UserQuery = QueryOf<'/api/v1/users'>
export type CreateUserRequest = Schemas['CreateUserRequest']
export type UpdateUserRequest = Schemas['UpdateUserRequest']

export type WorkloadReport = Schemas['WorkloadReport']
export type CrewWorkload = Schemas['CrewWorkload']
export type PositionWorkload = Schemas['PositionWorkload']

export type AuditEvent = Schemas['AuditEvent']
export type AuditPage = Schemas['PageResponseAuditEvent']
export type AuditQuery = QueryOf<'/api/v1/audit-events'>

export type PageInfo = Schemas['PageInfo']
export type Violation = Schemas['Violation']
export type Severity = NonNullable<Violation['severity']>

/** Paging standar kontrak: ?page=&size=&sort= (size maksimal 200). */
export interface PageQuery {
  page?: number
  size?: number
  sort?: string
}

/** Ukuran halaman terbesar yang diizinkan kontrak. */
export const MAX_PAGE_SIZE = 200

export type ScheduleResponse = Schemas['ScheduleResponse']
export type ScheduleItem = Schemas['ScheduleItem']
export type ScheduleDuty = Schemas['ScheduleDuty']
export type ScheduleLeg = Schemas['ScheduleLeg']
export type ScheduleCrewmate = Schemas['ScheduleCrewmate']
export type ScheduleAbsence = Schemas['ScheduleAbsence']
export type ScheduleQuery = QueryOf<'/api/v1/me/schedule'>
export type LimitsResponse = Schemas['LimitsResponse']
export type LimitUsage = Schemas['LimitUsage']

export type NotificationResponse = Schemas['NotificationResponse']
export type NotificationPage = Schemas['PageResponseNotificationResponse']
export type NotificationQuery = QueryOf<'/api/v1/notifications'>
export type NotificationType = NonNullable<NotificationResponse['type']>

export type LeaveRequestResponse = Schemas['LeaveRequestResponse']
export type LeaveRequestCreate = Schemas['LeaveRequestCreate']
export type LeavePage = Schemas['PageResponseLeaveRequestResponse']
export type LeaveQuery = QueryOf<'/api/v1/leave-requests'>
export type LeaveStatus = NonNullable<LeaveRequestResponse['status']>
export type LeaveType = LeaveRequestCreate['type']
export type LeaveConflict = Schemas['LeaveConflict']

export type SwapRequestResponse = Schemas['SwapRequestResponse']
export type SwapRequestCreate = Schemas['SwapRequestCreate']
export type SwapPage = Schemas['PageResponseSwapRequestResponse']
export type SwapQuery = QueryOf<'/api/v1/swap-requests'>
export type SwapStatus = NonNullable<SwapRequestResponse['status']>
export type SwapParty = Schemas['SwapParty']
export type SwapAssignmentSummary = Schemas['SwapAssignmentSummary']
export type SwapOptionsResponse = Schemas['SwapOptionsResponse']
export type SwapOptionCandidate = Schemas['SwapOptionCandidate']
export type SwapOptionAssignment = Schemas['SwapOptionAssignment']

export type SolverRunRequest = Schemas['SolverRunRequest']
export type SolverRunResponse = Schemas['SolverRunResponse']
export type SolverRunStatus = NonNullable<SolverRunResponse['status']>
export type SolverStats = Schemas['SolverStats']
export type SolverSuggestion = Schemas['SolverSuggestion']
export type SolverSuggestionsResponse = Schemas['SolverSuggestionsResponse']
export type SolverAcceptRequest = Schemas['SolverAcceptRequest']
export type SolverAcceptResponse = Schemas['SolverAcceptResponse']
export type SolverRejectedSuggestion = Schemas['SolverRejectedSuggestion']
