import type { RouteLocationRaw } from 'vue-router'
import type { NotificationResponse, Role } from '@/api/types'

/** Bidang payload yang dibaca (kontrak: JsonNode). Isi lain diabaikan. */
export function payloadString(notification: NotificationResponse, key: string): string | null {
  const payload = notification.payload
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return null
  const value = (payload as Record<string, unknown>)[key]
  return typeof value === 'string' && value.length > 0 ? value : null
}

export interface TargetContext {
  role: Role | null
  /** Bulan YYYY-MM dari periode di payload, bila diketahui. */
  monthOfPeriod: (periodId: string) => string | null
  /** Rute tujuan hanya dipakai bila fiturnya sudah aktif. */
  isEnabled: (routeName: string) => boolean
}

/**
 * Tujuan notifikasi menurut tipe (PRD frontend 14, tipe menurut kontrak; ADR 0002 butir 24).
 * null berarti notifikasi hanya ditandai dibaca.
 */
export function notificationTarget(
  notification: NotificationResponse,
  context: TargetContext,
): RouteLocationRaw | null {
  const enabled = (location: { name: string } & RouteLocationRaw) =>
    context.isEnabled(location.name) ? location : null
  switch (notification.type) {
    case 'ROSTER_PUBLISHED':
    case 'ASSIGNMENT_CHANGED': {
      if (context.role !== 'CREW') return null
      const periodId = payloadString(notification, 'periodId')
      const month = periodId ? context.monthOfPeriod(periodId) : null
      return enabled({ name: 'me', query: month ? { month } : {} })
    }
    case 'LEAVE_DECIDED':
      return context.role === 'CREW' ? enabled({ name: 'me-leave' }) : null
    case 'SWAP_REQUESTED':
    case 'SWAP_DECIDED':
      if (context.role === 'CREW') return enabled({ name: 'me-swaps' })
      return context.role === 'SCHEDULER' ? enabled({ name: 'swaps' }) : null
    default:
      // CREDENTIAL_EXPIRING dan tipe yang belum dikenal: hanya ditandai dibaca.
      return null
  }
}
