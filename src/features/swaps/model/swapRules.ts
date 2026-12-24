import type { Position, SwapRequestResponse, SwapStatus, Violation } from '@/api/types'
import type { Actor } from '@/shared/util/permissions'
import { hoursUntil } from '@/shared/util/time'

type SwapLike = Pick<
  SwapRequestResponse,
  'status' | 'requester' | 'target' | 'requesterCrewMemberId' | 'targetCrewMemberId'
>

export function requesterId(swap: SwapLike): string | null {
  return swap.requester?.crewMemberId ?? swap.requesterCrewMemberId ?? null
}

export function targetId(swap: SwapLike): string | null {
  return swap.target?.crewMemberId ?? swap.targetCrewMemberId ?? null
}

const OPEN: readonly SwapStatus[] = ['PENDING_PEER', 'PENDING_SCHEDULER']

export function isOpenSwap(status: SwapStatus | undefined): boolean {
  return status != null && OPEN.includes(status)
}

function isMe(actor: Actor, id: string | null): boolean {
  return actor.role === 'CREW' && actor.crewMemberId != null && id === actor.crewMemberId
}

/** Terima: rekan yang diminta, selama PENDING_PEER (PRD frontend 15). */
export function canAcceptSwap(swap: SwapLike, actor: Actor): boolean {
  return swap.status === 'PENDING_PEER' && isMe(actor, targetId(swap))
}

/** Tolak oleh rekan: sama dengan Terima. */
export function canDeclineSwap(swap: SwapLike, actor: Actor): boolean {
  return canAcceptSwap(swap, actor)
}

/** Batalkan: pengaju, selama permintaan masih terbuka. */
export function canCancelSwap(swap: SwapLike, actor: Actor): boolean {
  return isOpenSwap(swap.status) && isMe(actor, requesterId(swap))
}

/** Setujui dan tolak oleh scheduler: hanya PENDING_SCHEDULER. */
export function canApproveSwap(swap: SwapLike, actor: Actor): boolean {
  return actor.role === 'SCHEDULER' && swap.status === 'PENDING_SCHEDULER'
}

/** Permintaan masuk (saya target) atau keluar (saya pengaju). */
export function swapDirection(swap: SwapLike, actor: Actor): 'incoming' | 'outgoing' {
  return isMe(actor, targetId(swap)) ? 'incoming' : 'outgoing'
}

export type StepState = 'done' | 'active' | 'todo' | 'failed'
export interface SwapStep {
  key: 'peer' | 'scheduler' | 'done'
  state: StepState
}

/** Jalur tiga langkah (Rekan, Scheduler, Selesai) dengan langkah aktif. */
export function swapSteps(status: SwapStatus | undefined): SwapStep[] {
  const states: Record<SwapStatus, [StepState, StepState, StepState]> = {
    PENDING_PEER: ['active', 'todo', 'todo'],
    PENDING_SCHEDULER: ['done', 'active', 'todo'],
    APPROVED: ['done', 'done', 'done'],
    REJECTED: ['done', 'done', 'failed'],
    CANCELLED: ['done', 'done', 'failed'],
    EXPIRED: ['done', 'done', 'failed'],
  }
  const [peer, scheduler, done] = status ? states[status] : (['todo', 'todo', 'todo'] as const)
  return [
    { key: 'peer', state: peer },
    { key: 'scheduler', state: scheduler },
    { key: 'done', state: done },
  ]
}

/** Teks hitung mundur kedaluwarsa; tombol tidak pernah dimatikan karena jam klien (PRD 15). */
export function expiryCountdown(
  expiresAt: string | null | undefined,
): { key: string; n: number } | null {
  if (!expiresAt) return null
  const hours = hoursUntil(expiresAt)
  if (hours >= 24) return { key: 'swaps.expiresInDays', n: Math.floor(hours / 24) }
  if (hours >= 1) return { key: 'swaps.expiresInHours', n: hours }
  return { key: 'swaps.expiresSoon', n: 0 }
}

function isViolation(value: unknown): value is Violation {
  return typeof value === 'object' && value !== null && 'code' in value && 'severity' in value
}

/**
 * Pelanggaran dari validationSnapshot (kontrak: JsonNode berisi atRequest dan atDecision, masing-
 * masing {checkedAt, errors, warnings, violations[]}). Bentuk lain dianggap kosong.
 */
export function snapshotViolations(
  snapshot: unknown,
  which: 'atRequest' | 'atDecision' = 'atRequest',
): Violation[] {
  if (typeof snapshot !== 'object' || snapshot === null) return []
  const part = (snapshot as Record<string, unknown>)[which]
  if (typeof part !== 'object' || part === null) return []
  const list = (part as Record<string, unknown>).violations
  return Array.isArray(list) ? list.filter(isViolation) : []
}

/** Panjang alasan dan catatan dari kontrak (maxLength 300). */
export const SWAP_NOTE_MAX = 300

/** Penugasan sendiri yang akan dilepas, dari kartu duty di /me. */
export interface SwapSource {
  assignmentId: string
  pairingCode: string
  position: Position | null
  report: string
}
