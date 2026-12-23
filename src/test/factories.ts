import type {
  AssignmentResponse,
  Candidate,
  CrewMemberResponse,
  MeResponse,
  PairingDetail,
  PeriodResponse,
  PeriodSummary,
  TokenResponse,
  Violation,
} from '@/api/types'

let counter = 0

export function makeMe(overrides: Partial<MeResponse> = {}): MeResponse {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    username: 'scheduler1',
    role: 'SCHEDULER',
    crewMemberId: null,
    ...overrides,
  }
}

export function makeTokens(overrides: Partial<TokenResponse> = {}): TokenResponse {
  counter += 1
  return {
    accessToken: `access-${counter}`,
    refreshToken: `refresh-${counter}`,
    expiresInSeconds: 900,
    user: makeMe(),
    ...overrides,
  }
}

// ---- Data roster (FM1). Id berbentuk UUID agar lolos validasi rute. ----

export function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
}

export const PERIOD_ID = uuid(9001)
export const PAIRING_ID = uuid(9101)

export function makePeriod(overrides: Partial<PeriodResponse> = {}): PeriodResponse {
  return {
    id: PERIOD_ID,
    name: 'Januari 2027',
    startDate: '2027-01-01',
    endDate: '2027-01-31',
    status: 'DRAFT',
    version: 3,
    publishedAt: null,
    publishedBy: null,
    ...overrides,
  }
}

export function makeSummary(overrides: Partial<PeriodSummary> = {}): PeriodSummary {
  return {
    periodId: PERIOD_ID,
    status: 'DRAFT',
    pairings: 2,
    slots: { filled: 3, required: 4 },
    errors: 1,
    warnings: 2,
    crew: [],
    ...overrides,
  }
}

export function makeViolation(overrides: Partial<Violation> = {}): Violation {
  return {
    code: 'FLIGHT_TIME_7D_EXCEEDED',
    severity: 'ERROR',
    ruleId: 'R05',
    message: 'Jam terbang 7 hari 31,5 jam melewati batas 30 jam.',
    crew: { id: uuid(1), employeeNo: 'AD-1003', fullName: 'Rina Kusuma' },
    assignmentIds: [],
    pairingIds: [PAIRING_ID],
    windowStart: '2027-01-08T00:00:00Z',
    windowEnd: '2027-01-15T00:00:00Z',
    actual: 31.5,
    limit: 30,
    unit: 'jam',
    ...overrides,
  }
}

export function makeCrew(
  n: number,
  overrides: Partial<CrewMemberResponse> = {},
): CrewMemberResponse {
  return {
    id: uuid(n),
    employeeNo: `AD-${1000 + n}`,
    fullName: `Kru ${n}`,
    position: 'CAPTAIN',
    roleGroup: 'COCKPIT',
    status: 'ACTIVE',
    baseAirportId: uuid(8001),
    hiredOn: '2020-01-01',
    version: 1,
    ...overrides,
  }
}

export function makeAssignment(
  n: number,
  overrides: Partial<AssignmentResponse> = {},
): AssignmentResponse {
  return {
    id: uuid(5000 + n),
    crewMemberId: uuid(1),
    pairingId: PAIRING_ID,
    position: 'CAPTAIN',
    slotNo: 1,
    source: 'MANUAL',
    spanStart: '2027-01-05T00:00:00Z',
    spanEnd: '2027-01-05T08:00:00Z',
    version: 1,
    warnings: [],
    ...overrides,
  }
}

export function makePairingDetail(overrides: Partial<PairingDetail> = {}): PairingDetail {
  return {
    id: PAIRING_ID,
    periodId: PERIOD_ID,
    code: 'P2701-014',
    status: 'ACTIVE',
    aircraftTypeId: uuid(7001),
    aircraftTypeCode: 'A320',
    baseAirportId: uuid(8001),
    baseAirport: 'CGK',
    spanStart: '2027-01-05T00:00:00Z',
    spanEnd: '2027-01-05T08:00:00Z',
    complement: [
      { position: 'CAPTAIN', requiredCount: 1 },
      { position: 'FIRST_OFFICER', requiredCount: 1 },
    ],
    assignments: [
      {
        id: uuid(5001),
        crewMemberId: uuid(1),
        employeeNo: 'AD-1001',
        fullName: 'Kru 1',
        position: 'CAPTAIN',
        slotNo: 1,
        version: 4,
      },
    ],
    duties: {
      cockpit: [
        {
          dutyNo: 1,
          report: '2027-01-04T23:00:00Z',
          release: '2027-01-05T08:30:00Z',
          fdpMinutes: 540,
          flightMinutes: 300,
          legNos: [1],
        },
      ],
      cabin: [],
    },
    legs: [
      {
        dutyNo: 1,
        legNo: 1,
        flight: {
          id: uuid(6001),
          flightNo: 'AD101',
          origin: 'CGK',
          destination: 'SUB',
          schedDeparture: '2027-01-05T00:00:00Z',
          schedArrival: '2027-01-05T01:30:00Z',
          aircraftTypeId: uuid(7001),
          status: 'SCHEDULED',
        },
      },
    ],
    version: 2,
    ...overrides,
  }
}

export function makeCandidate(n: number, overrides: Partial<Candidate> = {}): Candidate {
  return {
    crewMemberId: uuid(n),
    employeeNo: `AD-${1000 + n}`,
    fullName: `Kru ${n}`,
    eligible: true,
    errorCount: 0,
    warningCount: 0,
    topViolation: undefined,
    ...overrides,
  }
}

export function page<T>(content: T[]) {
  return {
    content,
    page: { number: 0, size: 200, totalElements: content.length, totalPages: 1 },
  }
}
