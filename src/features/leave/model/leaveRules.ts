import type { LeaveRequestResponse, LeaveType } from '@/api/types'
import type { Actor } from '@/shared/util/permissions'

type LeaveLike = Pick<LeaveRequestResponse, 'status' | 'crewMemberId'>

/**
 * Jenis yang boleh diajukan kru. SICK ada di enum kontrak tetapi ditolak backend
 * (sickNotRequestable): sakit dicatat scheduler sebagai absensi (ADR 0002).
 */
export const REQUESTABLE_LEAVE_TYPES: readonly LeaveType[] = ['ANNUAL_LEAVE', 'TRAINING', 'OTHER']

/** Pemohon sendiri, hanya selama PENDING (PRD frontend 15). */
export function canCancelLeave(leave: LeaveLike, actor: Actor): boolean {
  return (
    actor.role === 'CREW' &&
    leave.status === 'PENDING' &&
    actor.crewMemberId != null &&
    leave.crewMemberId === actor.crewMemberId
  )
}

/** Setujui dan tolak: SCHEDULER, hanya selama PENDING. */
export function canDecideLeave(leave: LeaveLike, actor: Actor): boolean {
  return actor.role === 'SCHEDULER' && leave.status === 'PENDING'
}

/** Panjang catatan dan alasan dari kontrak (maxLength 300). */
export const LEAVE_NOTE_MAX = 300

interface PeriodRange {
  id?: string
  startDate?: string
  endDate?: string
}

/** Periode yang memuat tanggal WIB ini (untuk tautan bentrok ke roster), atau null. */
export function periodIdForDate(periods: readonly PeriodRange[], date: string): string | null {
  const found = periods.find(
    (p) => p.id && p.startDate && p.endDate && p.startDate <= date && date <= p.endDate,
  )
  return found?.id ?? null
}
