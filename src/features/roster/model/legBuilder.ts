import type { LegRequest } from '@/api/types'

/**
 * Penyusun leg pairing tanpa seret dan lepas (PRD frontend 13). Keadaan adalah daftar duty, tiap
 * duty berisi id penerbangan berurutan. Semua operasi murni dan mengembalikan keadaan baru;
 * duty kosong dibuang sehingga penomoran tetap rapat.
 */
export type Duties = readonly (readonly string[])[]

/** Leg dari pairing yang sudah ada menjadi keadaan penyusun (urut dutyNo lalu legNo). */
export function dutiesFromLegs(
  legs: readonly { flightId: string; dutyNo: number; legNo: number }[],
): string[][] {
  const sorted = [...legs].sort((a, b) => a.dutyNo - b.dutyNo || a.legNo - b.legNo)
  const byDuty = new Map<number, string[]>()
  for (const leg of sorted) {
    const list = byDuty.get(leg.dutyNo) ?? []
    list.push(leg.flightId)
    byDuty.set(leg.dutyNo, list)
  }
  return [...byDuty.values()]
}

function compact(duties: Duties): string[][] {
  return duties.map((d) => [...d]).filter((d) => d.length > 0)
}

export function contains(duties: Duties, flightId: string): boolean {
  return duties.some((d) => d.includes(flightId))
}

/** Menambah penerbangan di akhir duty `dutyIndex`; indeks sama dengan jumlah duty = duty baru. */
export function addToDuty(duties: Duties, flightId: string, dutyIndex: number): string[][] {
  if (contains(duties, flightId)) return compact(duties)
  const next = duties.map((d) => [...d])
  if (dutyIndex >= next.length) next.push([flightId])
  else next[Math.max(0, dutyIndex)]?.push(flightId)
  return compact(next)
}

export function removeLeg(duties: Duties, flightId: string): string[][] {
  return compact(duties.map((d) => d.filter((id) => id !== flightId)))
}

/** Memindah leg ke akhir duty lain; indeks sama dengan jumlah duty = duty baru. */
export function moveToDuty(duties: Duties, flightId: string, dutyIndex: number): string[][] {
  if (!contains(duties, flightId)) return compact(duties)
  const next = duties.map((d) => d.filter((id) => id !== flightId))
  if (dutyIndex >= next.length) next.push([flightId])
  else next[Math.max(0, dutyIndex)]?.push(flightId)
  return compact(next)
}

/** Naik atau turun satu posisi di dalam duty-nya. */
export function moveWithinDuty(duties: Duties, flightId: string, delta: -1 | 1): string[][] {
  return compact(
    duties.map((d) => {
      const index = d.indexOf(flightId)
      const target = index + delta
      if (index < 0 || target < 0 || target >= d.length) return [...d]
      const copy = [...d]
      ;[copy[index], copy[target]] = [copy[target] as string, copy[index] as string]
      return copy
    }),
  )
}

/** Badan permintaan: dutyNo mulai 1 per duty, legNo mulai 1 dan unik per pairing (PRD backend 7.4). */
export function buildLegs(duties: Duties): LegRequest[] {
  const legs: LegRequest[] = []
  let legNo = 1
  compact(duties).forEach((duty, dutyIndex) => {
    for (const flightId of duty) legs.push({ flightId, dutyNo: dutyIndex + 1, legNo: legNo++ })
  })
  return legs
}

export function legCount(duties: Duties): number {
  return duties.reduce((n, d) => n + d.length, 0)
}

/** Pairing hanya dapat dihapus selama tanpa penugasan (PRD frontend 13). */
export function canDeletePairing(assignmentCount: number): boolean {
  return assignmentCount === 0
}

/** Batas kode pairing dari kontrak PairingRequest. */
export const PAIRING_CODE_MAX = 16
