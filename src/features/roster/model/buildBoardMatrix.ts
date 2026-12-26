import type {
  AbsenceResponse,
  AbsenceType,
  AssignmentResponse,
  CrewMemberResponse,
  Position,
  Violation,
} from '@/api/types'
import { POSITION_ORDER } from '@/shared/util/domainLabels'
import { worstSeverity } from '@/shared/util/violations'
import { shortPairingCode } from '@/shared/util/pairingCode'

/**
 * Matriks Papan kru (PRD frontend 11): baris kru per posisi, kolom tanggal WIB. Fungsi murni;
 * tanggal disentuh dihitung oleh pemanggil lewat util waktu agar modul ini bebas zona.
 */
export type BoardCell =
  | { kind: 'empty'; date: string }
  | {
      kind: 'duty'
      date: string
      pairingId: string
      assignmentId: string
      /** Kode pairing lengkap, untuk label aksesibel. */
      code: string
      /** Kode singkat hanya pada sel pertama; sel lanjutan bergaya bersambung tanpa label. */
      label: string | null
      continued: boolean
      severity: 'ERROR' | 'WARNING' | null
    }
  | { kind: 'absence'; date: string; absenceType: AbsenceType }

export interface BoardRow {
  crew: CrewMemberResponse & { id: string }
  cells: BoardCell[]
  /** Pelanggaran yang tidak menempel pada sel (misalnya batas bulanan). */
  offCell: { errors: number; warnings: number }
  hasViolations: boolean
}

export interface BoardGroup {
  position: Position
  rows: BoardRow[]
}

export interface BoardInput {
  days: readonly string[]
  crew: readonly CrewMemberResponse[]
  assignments: readonly AssignmentResponse[]
  pairingCodes: ReadonlyMap<string, string>
  absences: ReadonlyMap<string, readonly AbsenceResponse[]>
  violations: readonly Violation[]
  /** Tanggal WIB pertama dan terakhir yang disentuh rentang [spanStart, spanEnd). */
  touchedDays: (spanStart: string, spanEnd: string) => { first: string; last: string }
}

export function buildBoardMatrix(input: BoardInput): BoardGroup[] {
  const assignmentsByCrew = new Map<string, AssignmentResponse[]>()
  for (const a of input.assignments) {
    if (!a.crewMemberId) continue
    const list = assignmentsByCrew.get(a.crewMemberId) ?? []
    list.push(a)
    assignmentsByCrew.set(a.crewMemberId, list)
  }

  const knownAssignments = new Set(input.assignments.map((a) => a.id))
  const byAssignment = new Map<string, Violation[]>()
  const offCellByCrew = new Map<string, Violation[]>()
  for (const v of input.violations) {
    const ids = (v.assignmentIds ?? []).filter((id) => knownAssignments.has(id))
    if (ids.length === 0) {
      const crewId = v.crew?.id
      if (crewId) offCellByCrew.set(crewId, [...(offCellByCrew.get(crewId) ?? []), v])
      continue
    }
    for (const id of ids) byAssignment.set(id, [...(byAssignment.get(id) ?? []), v])
  }

  const rowsByPosition = new Map<Position, BoardRow[]>()
  const sortedCrew = [...input.crew]
    .filter((c): c is CrewMemberResponse & { id: string } => typeof c.id === 'string')
    .sort((a, b) => (a.employeeNo ?? '').localeCompare(b.employeeNo ?? ''))

  for (const crew of sortedCrew) {
    const position = crew.position
    if (!position) continue
    const cells: BoardCell[] = input.days.map((date) => ({ kind: 'empty', date }))
    const dayIndex = new Map(input.days.map((d, i) => [d, i]))
    let cellViolations = 0

    for (const absence of input.absences.get(crew.id) ?? []) {
      if (!absence.startDate || !absence.endDate || !absence.type) continue
      for (const date of input.days) {
        if (date >= absence.startDate && date <= absence.endDate) {
          const i = dayIndex.get(date) as number
          cells[i] = { kind: 'absence', date, absenceType: absence.type }
        }
      }
    }

    const duties = [...(assignmentsByCrew.get(crew.id) ?? [])].sort((a, b) =>
      (a.spanStart ?? '').localeCompare(b.spanStart ?? ''),
    )
    for (const a of duties) {
      if (!a.id || !a.pairingId || !a.spanStart || !a.spanEnd) continue
      const { first, last } = input.touchedDays(a.spanStart, a.spanEnd)
      const violations = byAssignment.get(a.id) ?? []
      if (violations.length > 0) cellViolations += violations.length
      const severity = worstSeverity(violations)
      const fullCode = input.pairingCodes.get(a.pairingId) ?? ''
      const code = shortPairingCode(fullCode)
      let firstCell = true
      for (const date of input.days) {
        if (date < first || date > last) continue
        const i = dayIndex.get(date) as number
        cells[i] = {
          kind: 'duty',
          date,
          pairingId: a.pairingId,
          assignmentId: a.id,
          code: fullCode,
          label: firstCell ? code : null,
          continued: !firstCell,
          severity,
        }
        firstCell = false
      }
    }

    const offCell = offCellByCrew.get(crew.id) ?? []
    const row: BoardRow = {
      crew,
      cells,
      offCell: {
        errors: offCell.filter((v) => v.severity === 'ERROR').length,
        warnings: offCell.filter((v) => v.severity !== 'ERROR').length,
      },
      hasViolations: cellViolations > 0 || offCell.length > 0,
    }
    rowsByPosition.set(position, [...(rowsByPosition.get(position) ?? []), row])
  }

  return POSITION_ORDER.filter((p) => rowsByPosition.has(p)).map((position) => ({
    position,
    rows: rowsByPosition.get(position) as BoardRow[],
  }))
}

export interface BoardFilter {
  position?: Position | null
  violationsOnly?: boolean
  search?: string
}

export function filterBoard(groups: readonly BoardGroup[], filter: BoardFilter): BoardGroup[] {
  const needle = filter.search?.trim().toLowerCase() ?? ''
  return groups
    .filter((g) => !filter.position || g.position === filter.position)
    .map((g) => ({
      position: g.position,
      rows: g.rows.filter((row) => {
        if (filter.violationsOnly && !row.hasViolations) return false
        if (!needle) return true
        return (
          (row.crew.fullName ?? '').toLowerCase().includes(needle) ||
          (row.crew.employeeNo ?? '').toLowerCase().includes(needle)
        )
      }),
    }))
    .filter((g) => g.rows.length > 0)
}
