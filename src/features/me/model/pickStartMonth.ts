import type { PeriodResponse } from '@/api/types'
import { monthRange } from '@/shared/util/time'

/**
 * Periode yang terlihat oleh kru: sumber /me/schedule memuat periode PUBLISHED dan ARCHIVED
 * (kontrak), jadi keduanya dihitung sebagai "terbit" (ADR 0002 butir 25).
 */
export function isVisibleToCrew(period: PeriodResponse): boolean {
  return period.status === 'PUBLISHED' || period.status === 'ARCHIVED'
}

function overlapsMonth(period: PeriodResponse, month: string): boolean {
  const { from, to } = monthRange(month)
  return (period.startDate ?? '') <= to && (period.endDate ?? '') >= from
}

/**
 * Bulan awal /me (PRD frontend 14): bulan berjalan bila memotong periode terbit; bila tidak,
 * bulan awal periode terbit terbaru; null bila tidak ada periode terbit.
 */
export function pickStartMonth(periods: readonly PeriodResponse[], today: string): string | null {
  const visible = periods.filter(isVisibleToCrew).filter((p) => p.startDate && p.endDate)
  if (visible.length === 0) return null
  const current = today.slice(0, 7)
  if (visible.some((p) => overlapsMonth(p, current))) return current
  const latest = [...visible].sort((a, b) =>
    (b.startDate ?? '').localeCompare(a.startDate ?? ''),
  )[0]
  return latest?.startDate?.slice(0, 7) ?? null
}

/**
 * Tanggal asOf kartu batas jam: hari yang dipilih; bila tidak ada, hari ini bila ada di bulan
 * terlihat; bila tidak, akhir bulan terlihat.
 */
export function pickAsOf(month: string, today: string, selectedDay: string | null): string {
  if (selectedDay) return selectedDay
  const { from, to } = monthRange(month)
  return today >= from && today <= to ? today : to
}
