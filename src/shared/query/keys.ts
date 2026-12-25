/**
 * Semua kunci TanStack Query di satu tempat (PRD frontend 17). Awalan kunci sama dengan nama
 * di tabel invalidasi, sehingga invalidasi per awalan mengenai semua varian filternya.
 */
export const queryKeys = {
  periods: (filters: object = {}) => ['roster-periods', 'list', filters] as const,
  period: (id: string) => ['roster-periods', 'detail', id] as const,
  periodSummary: (id: string) => ['period-summary', id] as const,
  violations: (periodId: string, filters: object = {}) =>
    ['violations', periodId, filters] as const,
  pairings: (periodId: string, filters: object = {}) => ['pairings', periodId, filters] as const,
  pairing: (id: string) => ['pairings', 'detail', id] as const,
  candidates: (pairingId: string, position: string, slotNo?: number) =>
    ['candidates', pairingId, position, slotNo ?? null] as const,
  assignments: (periodId: string) => ['assignments', periodId] as const,
  crew: (filters: object = {}) => ['crew', 'list', filters] as const,
  crewMember: (id: string) => ['crew', 'detail', id] as const,
  qualifications: (crewId: string) => ['crew-qualifications', crewId] as const,
  credentials: (crewId: string) => ['crew-credentials', crewId] as const,
  absences: (crewId: string, range: object = {}) => ['absences', crewId, range] as const,
  crewSchedule: (crewId: string, range: object) => ['schedule', 'crew', crewId, range] as const,
  crewLimits: (crewId: string, asOf: string) => ['limits', 'crew', crewId, asOf] as const,
  flights: (periodId: string, filters: object = {}) => ['flights', periodId, filters] as const,
  aircraftTypes: (filters: object = {}) => ['aircraft-types', filters] as const,
  airports: (filters: object = {}) => ['airports', filters] as const,
  users: (filters: object = {}) => ['users', filters] as const,
  audit: (filters: object = {}) => ['audit', filters] as const,
  auditEvent: (id: string) => ['audit', 'detail', id] as const,
  workload: (periodId: string) => ['reports', 'workload', periodId] as const,
  schedule: (range: object) => ['schedule', range] as const,
  limits: (asOf: string) => ['limits', asOf] as const,
  notifications: (filters: object = {}) => ['notifications', 'list', filters] as const,
  unreadCount: () => ['notifications', 'unread-count'] as const,
  leaveRequests: (filters: object = {}) => ['leave-requests', 'list', filters] as const,
  leaveRequest: (id: string) => ['leave-requests', 'detail', id] as const,
  swapRequests: (filters: object = {}) => ['swap-requests', 'list', filters] as const,
  swapRequest: (id: string) => ['swap-requests', 'detail', id] as const,
  swapOptions: (assignmentId: string) => ['swap-options', assignmentId] as const,
  solverRuns: (periodId: string) => ['solver-runs', 'history', periodId] as const,
  solverRun: (id: string) => ['solver-runs', 'detail', id] as const,
  solverSuggestions: (id: string) => ['solver-runs', 'suggestions', id] as const,
} as const
