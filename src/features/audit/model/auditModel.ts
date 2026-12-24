import type { RouteLocationRaw } from 'vue-router'
import type { AuditEvent, AuditQuery } from '@/api/types'
import type { Role } from '@/shared/util/permissions'
import { endOfDayWibIso, wibToUtcIso } from '@/shared/util/time'

export type AuditAction = NonNullable<AuditQuery['action']>
export type AuditEntityType = NonNullable<AuditQuery['entityType']>

/** Label aksi dari enum kontrak; Record memaksa setiap nilai enum punya label. */
export const AUDIT_ACTION_LABEL_KEYS: Readonly<Record<AuditAction, string>> = {
  ASSIGNMENT_CREATED: 'audit.action.ASSIGNMENT_CREATED',
  ASSIGNMENT_UPDATED: 'audit.action.ASSIGNMENT_UPDATED',
  ASSIGNMENT_DELETED: 'audit.action.ASSIGNMENT_DELETED',
  PAIRING_CREATED: 'audit.action.PAIRING_CREATED',
  PAIRING_UPDATED: 'audit.action.PAIRING_UPDATED',
  PAIRING_DELETED: 'audit.action.PAIRING_DELETED',
  FLIGHT_CREATED: 'audit.action.FLIGHT_CREATED',
  FLIGHT_UPDATED: 'audit.action.FLIGHT_UPDATED',
  FLIGHT_DELETED: 'audit.action.FLIGHT_DELETED',
  PERIOD_CREATED: 'audit.action.PERIOD_CREATED',
  PERIOD_PUBLISHED: 'audit.action.PERIOD_PUBLISHED',
  PERIOD_REOPENED: 'audit.action.PERIOD_REOPENED',
  PERIOD_ARCHIVED: 'audit.action.PERIOD_ARCHIVED',
  CREW_CREATED: 'audit.action.CREW_CREATED',
  CREW_UPDATED: 'audit.action.CREW_UPDATED',
  QUALIFICATION_ADDED: 'audit.action.QUALIFICATION_ADDED',
  QUALIFICATION_REMOVED: 'audit.action.QUALIFICATION_REMOVED',
  CREDENTIAL_CREATED: 'audit.action.CREDENTIAL_CREATED',
  CREDENTIAL_UPDATED: 'audit.action.CREDENTIAL_UPDATED',
  ABSENCE_CREATED: 'audit.action.ABSENCE_CREATED',
  ABSENCE_DELETED: 'audit.action.ABSENCE_DELETED',
  USER_CREATED: 'audit.action.USER_CREATED',
  USER_UPDATED: 'audit.action.USER_UPDATED',
  LOGIN_SUCCEEDED: 'audit.action.LOGIN_SUCCEEDED',
  LOGIN_FAILED: 'audit.action.LOGIN_FAILED',
  REFRESH_TOKEN_REUSED: 'audit.action.REFRESH_TOKEN_REUSED',
  AIRPORT_CREATED: 'audit.action.AIRPORT_CREATED',
  AIRPORT_UPDATED: 'audit.action.AIRPORT_UPDATED',
  AIRCRAFT_TYPE_CREATED: 'audit.action.AIRCRAFT_TYPE_CREATED',
  AIRCRAFT_TYPE_UPDATED: 'audit.action.AIRCRAFT_TYPE_UPDATED',
  COMPLEMENTS_REPLACED: 'audit.action.COMPLEMENTS_REPLACED',
  LEAVE_REQUESTED: 'audit.action.LEAVE_REQUESTED',
  LEAVE_APPROVED: 'audit.action.LEAVE_APPROVED',
  LEAVE_REJECTED: 'audit.action.LEAVE_REJECTED',
  LEAVE_CANCELLED: 'audit.action.LEAVE_CANCELLED',
  SWAP_REQUESTED: 'audit.action.SWAP_REQUESTED',
  SWAP_ACCEPTED: 'audit.action.SWAP_ACCEPTED',
  SWAP_DECLINED: 'audit.action.SWAP_DECLINED',
  SWAP_CANCELLED: 'audit.action.SWAP_CANCELLED',
  SWAP_APPROVED: 'audit.action.SWAP_APPROVED',
  SWAP_REJECTED: 'audit.action.SWAP_REJECTED',
  SWAP_EXPIRED: 'audit.action.SWAP_EXPIRED',
  SOLVER_RUN_REQUESTED: 'audit.action.SOLVER_RUN_REQUESTED',
  SOLVER_RUN_COMPLETED: 'audit.action.SOLVER_RUN_COMPLETED',
  SOLVER_RUN_ACCEPTED: 'audit.action.SOLVER_RUN_ACCEPTED',
  SOLVER_RUN_CANCELLED: 'audit.action.SOLVER_RUN_CANCELLED',
}
export const AUDIT_ACTIONS = Object.keys(AUDIT_ACTION_LABEL_KEYS) as AuditAction[]

export const AUDIT_ENTITY_LABEL_KEYS: Readonly<Record<AuditEntityType, string>> = {
  ASSIGNMENT: 'audit.entity.ASSIGNMENT',
  PAIRING: 'audit.entity.PAIRING',
  FLIGHT: 'audit.entity.FLIGHT',
  ROSTER_PERIOD: 'audit.entity.ROSTER_PERIOD',
  CREW_MEMBER: 'audit.entity.CREW_MEMBER',
  USER: 'audit.entity.USER',
  AIRPORT: 'audit.entity.AIRPORT',
  AIRCRAFT_TYPE: 'audit.entity.AIRCRAFT_TYPE',
  LEAVE_REQUEST: 'audit.entity.LEAVE_REQUEST',
  SWAP_REQUEST: 'audit.entity.SWAP_REQUEST',
  SOLVER_RUN: 'audit.entity.SOLVER_RUN',
}

export function actionLabelKey(action: string | undefined): string | null {
  return action && action in AUDIT_ACTION_LABEL_KEYS
    ? AUDIT_ACTION_LABEL_KEYS[action as AuditAction]
    : null
}
export function entityLabelKey(type: string | undefined): string | null {
  return type && type in AUDIT_ENTITY_LABEL_KEYS
    ? AUDIT_ENTITY_LABEL_KEYS[type as AuditEntityType]
    : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Alasan perubahan bila backend mencatatnya di `after` (PRD backend 15.2): `changeReason` pada
 * perubahan periode PUBLISHED, `reason` pada PERIOD_REOPENED. Selain itu tidak ada.
 */
export function auditReason(after: unknown): string | null {
  if (!isRecord(after)) return null
  for (const key of ['changeReason', 'reason']) {
    const value = after[key]
    if (typeof value === 'string' && value.trim() !== '') return value
  }
  return null
}

/** Dokumen JSON menjadi pasangan kunci bertitik dan nilai teks, untuk dibaca manusia. */
export function flattenDoc(value: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>()
  const visit = (node: unknown, path: string): void => {
    if (Array.isArray(node)) {
      if (node.length === 0) out.set(path, '[]')
      node.forEach((item, index) => visit(item, `${path}[${index}]`))
    } else if (isRecord(node)) {
      const entries = Object.entries(node)
      if (entries.length === 0 && path) out.set(path, '{}')
      for (const [key, child] of entries) visit(child, path ? `${path}.${key}` : key)
    } else if (path) {
      out.set(path, node === null || node === undefined ? '–' : String(node))
    }
  }
  visit(value, prefix)
  return out
}

export interface AuditDiffRow {
  key: string
  before: string | null
  after: string | null
  changed: boolean
}

/** Baris before/after per kunci, urutan kunci menurut kemunculan; `changed` bila nilainya beda. */
export function diffDocs(before: unknown, after: unknown): AuditDiffRow[] {
  const a = flattenDoc(before)
  const b = flattenDoc(after)
  const keys = [...new Set([...a.keys(), ...b.keys()])]
  return keys.map((key) => {
    const was = a.get(key) ?? null
    const now = b.get(key) ?? null
    return { key, before: was, after: now, changed: was !== now }
  })
}

const S: readonly Role[] = ['SCHEDULER']
const SA: readonly Role[] = ['SCHEDULER', 'ADMIN']
const A: readonly Role[] = ['ADMIN']

/**
 * Tautan ke layar objek bila ada dan boleh dibuka peran ini (peran sama dengan meta rute).
 * Penugasan tidak punya layar sendiri; objek yang sudah dihapus tidak ditautkan.
 */
export function auditTarget(
  event: Pick<AuditEvent, 'entityType' | 'entityId' | 'rosterPeriodId' | 'action'>,
  role: Role | null | undefined,
): RouteLocationRaw | null {
  if (!role || !event.entityId || event.action?.endsWith('_DELETED')) return null
  const allow = (roles: readonly Role[], to: RouteLocationRaw) => (roles.includes(role) ? to : null)
  const periodId = event.rosterPeriodId
  switch (event.entityType) {
    case 'ROSTER_PERIOD':
      return allow(SA, { name: 'period-roster', params: { periodId: event.entityId } })
    case 'PAIRING':
      return periodId
        ? allow(SA, {
            name: 'period-roster',
            params: { periodId },
            query: { pairing: event.entityId },
          })
        : null
    case 'FLIGHT':
      return periodId ? allow(SA, { name: 'flights', query: { period: periodId } }) : null
    case 'CREW_MEMBER':
      return allow(SA, { name: 'crew-detail', params: { crewId: event.entityId } })
    case 'USER':
      return allow(A, { name: 'users' })
    case 'AIRPORT':
      return allow(SA, { name: 'reference', query: { tab: 'airports' } })
    case 'AIRCRAFT_TYPE':
      return allow(SA, { name: 'reference', query: { tab: 'types' } })
    case 'LEAVE_REQUEST':
      return allow(S, { name: 'leave' })
    case 'SWAP_REQUEST':
      return allow(S, { name: 'swaps' })
    case 'SOLVER_RUN':
      return periodId ? allow(S, { name: 'period-solver', params: { periodId } }) : null
    default:
      return null
  }
}

/**
 * Rentang tanggal WIB di filter menjadi instan `from`/`to`: awal hari `from` dan akhir hari `to`
 * (23:59:59 WIB), keduanya UTC.
 */
export function dateRangeToInstants(from: string, to: string): { from?: string; to?: string } {
  const out: { from?: string; to?: string } = {}
  if (from) out.from = wibToUtcIso(from, '00:00')
  if (to) out.to = endOfDayWibIso(to)
  return out
}
