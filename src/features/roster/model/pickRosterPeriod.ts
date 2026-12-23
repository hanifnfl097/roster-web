import type { PeriodResponse } from '@/api/types'

/** Periode untuk /roster: DRAFT terbaru, lalu yang terbaru; null bila kosong (PRD frontend 8). */
export function pickRosterPeriod(list: readonly PeriodResponse[]): PeriodResponse | null {
  const sorted = [...list].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? ''))
  return sorted.find((p) => p.status === 'DRAFT') ?? sorted[0] ?? null
}
