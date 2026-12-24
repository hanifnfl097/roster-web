import type { ComplementItem, Position } from '@/api/types'
import { POSITION_ORDER } from '@/shared/util/domainLabels'

/** Batas jumlah dari kontrak ComplementItem.requiredCount (lebih dari 0, maksimal 32767). */
export const COMPLEMENT_MAX = 32767

export interface ComplementRow {
  position: Position | null
  requiredCount: number | null
}

export type ComplementProblem = 'missingPosition' | 'invalidCount' | 'duplicatePosition' | 'empty'

/**
 * Komplemen dikirim utuh (PRD frontend 13). Cek klien: setiap baris punya posisi dan jumlah sah,
 * posisi tidak berulang, minimal satu baris. Backend tetap penentu.
 */
export function complementProblem(rows: readonly ComplementRow[]): ComplementProblem | null {
  if (rows.length === 0) return 'empty'
  const seen = new Set<Position>()
  for (const row of rows) {
    if (!row.position) return 'missingPosition'
    if (
      row.requiredCount == null ||
      !Number.isInteger(row.requiredCount) ||
      row.requiredCount < 1 ||
      row.requiredCount > COMPLEMENT_MAX
    )
      return 'invalidCount'
    if (seen.has(row.position)) return 'duplicatePosition'
    seen.add(row.position)
  }
  return null
}

/** Baris sah menjadi badan permintaan, berurutan menurut urutan posisi roster. */
export function toComplements(rows: readonly ComplementRow[]): ComplementItem[] {
  return rows
    .filter((r): r is { position: Position; requiredCount: number } =>
      Boolean(r.position && r.requiredCount),
    )
    .sort((a, b) => POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position))
    .map((r) => ({ position: r.position, requiredCount: r.requiredCount }))
}

export function toRows(items: readonly ComplementItem[] | undefined): ComplementRow[] {
  return (items ?? []).map((i) => ({
    position: i.position ?? null,
    requiredCount: i.requiredCount ?? null,
  }))
}
