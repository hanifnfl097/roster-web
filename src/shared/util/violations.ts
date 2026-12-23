import type { Violation } from '@/api/types'

/**
 * Penataan pelanggaran dari API untuk ditampilkan (PRD frontend 12). Tidak menilai aturan:
 * hanya mengurutkan dan mengelompokkan objek yang dikirim backend, tanpa mengubah teksnya.
 */
export type ViolationGrouping = 'crew' | 'code'

export interface ViolationGroup {
  key: string
  /** Judul kelompok: nama dan nomor pegawai, atau kode pelanggaran. */
  title: string | null
  errors: number
  warnings: number
  items: Violation[]
}

const severityRank = (v: Violation): number => (v.severity === 'ERROR' ? 0 : 1)

/** ERROR sebelum WARNING, lalu kode, lalu awal jendela waktu. */
export function compareViolations(a: Violation, b: Violation): number {
  return (
    severityRank(a) - severityRank(b) ||
    (a.code ?? '').localeCompare(b.code ?? '') ||
    (a.windowStart ?? '').localeCompare(b.windowStart ?? '')
  )
}

export function sortViolations(violations: readonly Violation[]): Violation[] {
  return [...violations].sort(compareViolations)
}

/** Judul kelompok kru; null bila pelanggaran tidak menyangkut kru tertentu (misalnya kursi kosong). */
function crewTitle(v: Violation): string | null {
  const crew = v.crew
  if (!crew?.fullName && !crew?.employeeNo) return null
  return crew.employeeNo
    ? `${crew.fullName ?? ''} (${crew.employeeNo})`.trim()
    : (crew.fullName ?? null)
}

/** Kelompok berurutan: kelompok yang memuat ERROR lebih dulu, lalu judul. */
export function groupViolations(
  violations: readonly Violation[],
  by: ViolationGrouping,
): ViolationGroup[] {
  const groups = new Map<string, ViolationGroup>()
  for (const v of sortViolations(violations)) {
    const key = by === 'crew' ? (v.crew?.id ?? 'none') : (v.code ?? 'none')
    let group = groups.get(key)
    if (!group) {
      group = {
        key,
        title: by === 'crew' ? crewTitle(v) : (v.code ?? null),
        errors: 0,
        warnings: 0,
        items: [],
      }
      groups.set(key, group)
    }
    group.items.push(v)
    if (v.severity === 'ERROR') group.errors += 1
    else group.warnings += 1
  }
  return [...groups.values()].sort(
    (a, b) =>
      Number(b.errors > 0) - Number(a.errors > 0) ||
      (a.title ?? '\uffff').localeCompare(b.title ?? '\uffff'),
  )
}

export interface ViolationCounts {
  errors: number
  warnings: number
}

/** Jumlah ERROR dan WARNING per pairing, dari pairingIds pada setiap pelanggaran. */
export function countByPairing(violations: readonly Violation[]): Map<string, ViolationCounts> {
  const counts = new Map<string, ViolationCounts>()
  for (const v of violations) {
    for (const id of new Set(v.pairingIds ?? [])) {
      const entry = counts.get(id) ?? { errors: 0, warnings: 0 }
      if (v.severity === 'ERROR') entry.errors += 1
      else entry.warnings += 1
      counts.set(id, entry)
    }
  }
  return counts
}

/** Pelanggaran yang melibatkan satu penugasan (penanda di baris slot). */
export function violationsForAssignment(
  violations: readonly Violation[],
  assignmentId: string,
): Violation[] {
  return violations.filter((v) => (v.assignmentIds ?? []).includes(assignmentId))
}

/** Tingkat terberat sebuah kumpulan: ERROR, WARNING, atau null bila kosong. */
export function worstSeverity(violations: readonly Violation[]): 'ERROR' | 'WARNING' | null {
  if (violations.some((v) => v.severity === 'ERROR')) return 'ERROR'
  return violations.length > 0 ? 'WARNING' : null
}

/** Nada batang pemakaian: hanya warna, keputusan pelanggaran tetap dari backend (PRD 9). */
export type MeterTone = 'ok' | 'warn' | 'over'

export const METER_WARN_RATIO = 0.9

export function meterTone(used: number, limit: number): MeterTone {
  if (!(limit > 0)) return 'ok'
  const ratio = used / limit
  if (ratio >= 1) return 'over'
  return ratio >= METER_WARN_RATIO ? 'warn' : 'ok'
}
