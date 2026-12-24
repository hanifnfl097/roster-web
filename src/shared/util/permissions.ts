/**
 * Peran menjadi kemampuan bernama (PRD frontend 7). Hanya untuk menampilkan atau
 * menyembunyikan tombol; izin sebenarnya dijaga backend.
 */
import type { Role } from '@/api/types'

export type { Role }

export const ROLES: readonly Role[] = ['ADMIN', 'SCHEDULER', 'CREW']

export type Capability =
  | 'viewDraftRoster'
  | 'viewViolations'
  | 'viewAudit'
  | 'viewReports'
  | 'editAssignments'
  | 'runValidation'
  | 'runSolver'
  | 'publishPeriod'
  | 'reopenPeriod'
  | 'archivePeriod'
  | 'editPeriodFlightsPairings'
  | 'editAbsences'
  | 'editCrewData'
  | 'editReference'
  | 'manageUsers'
  | 'resetDemoData'
  | 'approveLeave'
  | 'approveSwap'
  | 'requestLeave'
  | 'requestSwap'
  | 'viewMySchedule'

const A: Role = 'ADMIN'
const S: Role = 'SCHEDULER'
const C: Role = 'CREW'

export const CAPABILITIES: Readonly<Record<Capability, readonly Role[]>> = {
  viewDraftRoster: [A, S],
  viewViolations: [A, S],
  viewAudit: [A, S],
  viewReports: [A, S],
  editAssignments: [S],
  runValidation: [S],
  runSolver: [S],
  publishPeriod: [S],
  reopenPeriod: [A],
  archivePeriod: [A, S],
  editPeriodFlightsPairings: [A, S],
  editAbsences: [A, S],
  editCrewData: [A],
  editReference: [A],
  manageUsers: [A],
  resetDemoData: [A],
  approveLeave: [S],
  approveSwap: [S],
  requestLeave: [C],
  requestSwap: [C],
  viewMySchedule: [C],
}

export function can(role: Role | null | undefined, capability: Capability): boolean {
  return role != null && CAPABILITIES[capability].includes(role)
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

/** Kunci i18n label peran (ditulis lengkap agar pemeriksa i18n dapat melacaknya). */
export const ROLE_LABEL_KEYS: Readonly<Record<Role, string>> = {
  ADMIN: 'roles.ADMIN',
  SCHEDULER: 'roles.SCHEDULER',
  CREW: 'roles.CREW',
}

/** Pengguna yang sedang masuk, untuk izin yang bergantung pada kepemilikan (cuti, tukar jadwal). */
export interface Actor {
  role: Role | null
  crewMemberId: string | null
}
