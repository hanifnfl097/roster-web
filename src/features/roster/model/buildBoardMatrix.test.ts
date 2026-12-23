import { describe, expect, it } from 'vitest'
import type { AbsenceResponse } from '@/api/types'
import { makeAssignment, makeCrew, makeViolation, PAIRING_ID, uuid } from '@/test/factories'
import { eachDayWib, lastDayTouchedWib, toWibDate } from '@/shared/util/time'
import { buildBoardMatrix, filterBoard, type BoardCell, type BoardInput } from './buildBoardMatrix'

const days = eachDayWib('2027-01-01', '2027-01-07')
const touchedDays = (start: string, end: string) => ({
  first: toWibDate(start),
  last: lastDayTouchedWib(end),
})

function input(overrides: Partial<BoardInput> = {}): BoardInput {
  return {
    days,
    crew: [makeCrew(1)],
    assignments: [],
    pairingCodes: new Map([[PAIRING_ID, 'P2701-014']]),
    absences: new Map(),
    violations: [],
    touchedDays,
    ...overrides,
  }
}

function cellsOf(result: ReturnType<typeof buildBoardMatrix>, crewN = 1): BoardCell[] {
  const row = result.flatMap((g) => g.rows).find((r) => r.crew.id === uuid(crewN))
  return row?.cells ?? []
}

const kinds = (cells: BoardCell[]) =>
  cells.map((c) => (c.kind === 'duty' ? (c.label ?? '~') : c.kind === 'absence' ? 'A' : '.'))

describe('buildBoardMatrix', () => {
  it('places a one-day pairing on its WIB date with the short code', () => {
    const result = buildBoardMatrix(
      input({
        assignments: [
          makeAssignment(1, { spanStart: '2027-01-03T00:00:00Z', spanEnd: '2027-01-03T09:00:00Z' }),
        ],
      }),
    )
    expect(kinds(cellsOf(result))).toEqual(['.', '.', '014', '.', '.', '.', '.'])
  })

  it('places a pairing that crosses midnight in Asia/Jakarta on both days', () => {
    // 3 Jan 14:00Z = 21:00 WIB; 3 Jan 19:00Z = 4 Jan 02:00 WIB.
    const result = buildBoardMatrix(
      input({
        assignments: [
          makeAssignment(1, { spanStart: '2027-01-03T14:00:00Z', spanEnd: '2027-01-03T19:00:00Z' }),
        ],
      }),
    )
    expect(kinds(cellsOf(result))).toEqual(['.', '.', '014', '~', '.', '.', '.'])
    const second = cellsOf(result)[3]
    expect(second?.kind === 'duty' && second.continued).toBe(true)
  })

  it('places a three-day pairing and does not touch the day its span ends at midnight', () => {
    // 2 Jan 00:00 WIB sampai 5 Jan 00:00 WIB = tanggal 2, 3, 4.
    const result = buildBoardMatrix(
      input({
        assignments: [
          makeAssignment(1, { spanStart: '2027-01-01T17:00:00Z', spanEnd: '2027-01-04T17:00:00Z' }),
        ],
      }),
    )
    expect(kinds(cellsOf(result))).toEqual(['.', '014', '~', '~', '.', '.', '.'])
  })

  it('marks cells of assignments named in violations; others go to the end of the row', () => {
    const a1 = makeAssignment(1, {
      spanStart: '2027-01-02T00:00:00Z',
      spanEnd: '2027-01-02T08:00:00Z',
    })
    const a2 = makeAssignment(2, {
      spanStart: '2027-01-05T00:00:00Z',
      spanEnd: '2027-01-05T08:00:00Z',
    })
    const result = buildBoardMatrix(
      input({
        assignments: [a1, a2],
        violations: [
          makeViolation({ assignmentIds: [a1.id as string], severity: 'WARNING' }),
          makeViolation({ assignmentIds: [a2.id as string], severity: 'ERROR' }),
          makeViolation({ assignmentIds: [], severity: 'ERROR', crew: { id: uuid(1) } }),
          makeViolation({
            assignmentIds: [uuid(9999)],
            severity: 'WARNING',
            crew: { id: uuid(1) },
          }),
        ],
      }),
    )
    const cells = cellsOf(result)
    expect(cells[1]?.kind === 'duty' && cells[1].severity).toBe('WARNING')
    expect(cells[4]?.kind === 'duty' && cells[4].severity).toBe('ERROR')
    const row = result[0]?.rows[0]
    expect(row?.offCell).toEqual({ errors: 1, warnings: 1 })
    expect(row?.hasViolations).toBe(true)
  })

  it('shows absences and lets a duty take precedence on the same day', () => {
    const absence: AbsenceResponse = {
      id: uuid(70),
      type: 'ANNUAL_LEAVE',
      startDate: '2027-01-04',
      endDate: '2027-01-06',
      version: 1,
    }
    const result = buildBoardMatrix(
      input({
        absences: new Map([[uuid(1), [absence, { id: uuid(71) }]]]),
        assignments: [
          makeAssignment(1, { spanStart: '2027-01-05T00:00:00Z', spanEnd: '2027-01-05T08:00:00Z' }),
        ],
      }),
    )
    expect(kinds(cellsOf(result))).toEqual(['.', '.', '.', 'A', '014', 'A', '.'])
  })

  it('groups crew by position in the PRD order and sorts by employee number', () => {
    const result = buildBoardMatrix(
      input({
        crew: [
          makeCrew(4, { position: 'FLIGHT_ATTENDANT' }),
          makeCrew(3, { position: 'CAPTAIN' }),
          makeCrew(2, { position: 'PURSER' }),
          makeCrew(1, { position: 'CAPTAIN' }),
          makeCrew(5, { position: undefined }),
          makeCrew(6, { id: undefined }),
        ],
      }),
    )
    expect(result.map((g) => g.position)).toEqual(['CAPTAIN', 'PURSER', 'FLIGHT_ATTENDANT'])
    expect(result[0]?.rows.map((r) => r.crew.employeeNo)).toEqual(['AD-1001', 'AD-1003'])
  })

  it('skips incomplete assignments', () => {
    const result = buildBoardMatrix(
      input({
        assignments: [
          makeAssignment(1, { spanEnd: undefined }),
          makeAssignment(2, { crewMemberId: undefined }),
        ],
      }),
    )
    expect(kinds(cellsOf(result)).every((k) => k === '.')).toBe(true)
  })
})

describe('filterBoard', () => {
  const groups = buildBoardMatrix(
    input({
      crew: [
        makeCrew(1, { fullName: 'Andi Saputra' }),
        makeCrew(2, { fullName: 'Budi', position: 'PURSER' }),
      ],
      violations: [makeViolation({ crew: { id: uuid(2) }, assignmentIds: [] })],
    }),
  )

  it('filters by position, violations and name or employee number', () => {
    expect(filterBoard(groups, { position: 'PURSER' }).map((g) => g.position)).toEqual(['PURSER'])
    expect(
      filterBoard(groups, { violationsOnly: true }).flatMap((g) => g.rows.map((r) => r.crew.id)),
    ).toEqual([uuid(2)])
    expect(filterBoard(groups, { search: 'andi' })[0]?.rows).toHaveLength(1)
    expect(filterBoard(groups, { search: 'ad-1002' })[0]?.position).toBe('PURSER')
    expect(filterBoard(groups, { search: 'tidak ada' })).toEqual([])
  })
})
