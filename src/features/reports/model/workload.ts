import type { CrewWorkload, PeriodResponse, Position } from '@/api/types'

/**
 * Periode bawaan laporan: periode PUBLISHED terbaru (roster yang sudah berlaku), bila tidak ada
 * periode terbaru apa pun statusnya.
 */
export function defaultReportPeriodId(periods: readonly PeriodResponse[]): string | null {
  const sorted = [...periods].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? ''))
  return (sorted.find((p) => p.status === 'PUBLISHED') ?? sorted[0])?.id ?? null
}

export function byPosition(
  rows: readonly CrewWorkload[],
  position: Position | null,
): CrewWorkload[] {
  return position ? rows.filter((r) => r.position === position) : [...rows]
}

/**
 * Dua angka ringkasan PRD frontend 16 yang memang dihitung di klien: rata-rata dan simpangan
 * baku populasi jam terbang (menit) antarkru yang sedang ditampilkan.
 */
export function flightSpread(rows: readonly CrewWorkload[]): {
  n: number
  mean: number
  stdDev: number
} {
  const values = rows.map((r) => r.flightMinutes ?? 0)
  const n = values.length
  if (n === 0) return { n: 0, mean: 0, stdDev: 0 }
  const mean = values.reduce((sum, v) => sum + v, 0) / n
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n
  return { n, mean, stdDev: Math.sqrt(variance) }
}

/** Menit menjadi jam dengan satu desimal, untuk sumbu dan tooltip grafik. */
export function minutesToHours(minutes: number): number {
  return Math.round((minutes / 60) * 10) / 10
}

export interface ChartBars {
  labels: string[]
  hours: number[]
}

/** Batang per kru, terbanyak di atas; label nama dan nomor pegawai. */
export function workloadBars(rows: readonly CrewWorkload[]): ChartBars {
  const sorted = [...rows].sort(
    (a, b) =>
      (b.flightMinutes ?? 0) - (a.flightMinutes ?? 0) ||
      (a.employeeNo ?? '').localeCompare(b.employeeNo ?? ''),
  )
  return {
    labels: sorted.map((r) => `${r.fullName ?? ''} (${r.employeeNo ?? ''})`),
    hours: sorted.map((r) => minutesToHours(r.flightMinutes ?? 0)),
  }
}
