import type {
  AircraftTypeResponse,
  AirportResponse,
  FlightResponse,
  PairingResponse,
  Violation,
} from '@/api/types'
import { countByPairing, type ViolationCounts } from '@/shared/util/violations'

/** Satu baris tabel Daftar pairing (PRD frontend 11). Hanya menata data API. */
export interface PairingRow {
  id: string
  code: string
  spanStart: string
  route: string
  aircraftTypeId: string
  aircraftType: string
  baseAirportId: string
  base: string
  filled: number
  required: number
  unfilled: boolean
  errors: number
  warnings: number
}

export interface PairingRowLookups {
  flights: ReadonlyMap<string, FlightResponse>
  airports: ReadonlyMap<string, AirportResponse>
  aircraftTypes: ReadonlyMap<string, AircraftTypeResponse>
}

export function indexById<T extends { id?: string }>(items: readonly T[]): Map<string, T> {
  const map = new Map<string, T>()
  for (const item of items) if (item.id) map.set(item.id, item)
  return map
}

const UNKNOWN = '?'

/** Rangkaian kode bandara leg berurutan, misalnya CGK-SUB-CGK. */
export function routeOf(pairing: PairingResponse, lookups: PairingRowLookups): string {
  const legs = [...(pairing.legs ?? [])].sort((a, b) => (a.legNo ?? 0) - (b.legNo ?? 0))
  const codes: string[] = []
  for (const leg of legs) {
    const flight = leg.flightId ? lookups.flights.get(leg.flightId) : undefined
    const origin = flight?.originId ? lookups.airports.get(flight.originId)?.iataCode : undefined
    const destination = flight?.destinationId
      ? lookups.airports.get(flight.destinationId)?.iataCode
      : undefined
    if (codes.length === 0) codes.push(origin ?? UNKNOWN)
    else if (codes[codes.length - 1] !== (origin ?? UNKNOWN)) codes.push(origin ?? UNKNOWN)
    codes.push(destination ?? UNKNOWN)
  }
  return codes.join('-')
}

const NO_COUNTS: ViolationCounts = { errors: 0, warnings: 0 }

export function buildPairingRows(
  pairings: readonly PairingResponse[],
  violations: readonly Violation[],
  lookups: PairingRowLookups,
): PairingRow[] {
  const counts = countByPairing(violations)
  return pairings
    .filter((p): p is PairingResponse & { id: string } => typeof p.id === 'string')
    .map((p) => {
      const filled = p.filledSlots ?? 0
      const required = p.requiredSlots ?? 0
      const c = counts.get(p.id) ?? NO_COUNTS
      return {
        id: p.id,
        code: p.code ?? '',
        spanStart: p.spanStart ?? '',
        route: routeOf(p, lookups),
        aircraftTypeId: p.aircraftTypeId ?? '',
        aircraftType:
          (p.aircraftTypeId && lookups.aircraftTypes.get(p.aircraftTypeId)?.code) || UNKNOWN,
        baseAirportId: p.baseAirportId ?? '',
        base: (p.baseAirportId && lookups.airports.get(p.baseAirportId)?.iataCode) || UNKNOWN,
        filled,
        required,
        unfilled: filled < required,
        errors: c.errors,
        warnings: c.warnings,
      }
    })
    .sort((a, b) => a.spanStart.localeCompare(b.spanStart) || a.code.localeCompare(b.code))
}

export interface PairingRowFilter {
  problemsOnly?: boolean
  aircraftTypeId?: string | null
  baseAirportId?: string | null
  /** Tanggal WIB YYYY-MM-DD, inklusif, dibandingkan dengan tanggal keberangkatan pertama. */
  fromDate?: string | null
  toDate?: string | null
}

/** Filter di klien untuk yang tidak didukung parameter API (unfilled dikirim ke API). */
export function filterPairingRows(
  rows: readonly PairingRow[],
  filter: PairingRowFilter,
  dateOf: (instant: string) => string,
): PairingRow[] {
  return rows.filter((row) => {
    if (filter.problemsOnly && row.errors + row.warnings === 0) return false
    if (filter.aircraftTypeId && row.aircraftTypeId !== filter.aircraftTypeId) return false
    if (filter.baseAirportId && row.baseAirportId !== filter.baseAirportId) return false
    if (filter.fromDate || filter.toDate) {
      const date = row.spanStart ? dateOf(row.spanStart) : ''
      if (filter.fromDate && date < filter.fromDate) return false
      if (filter.toDate && date > filter.toDate) return false
    }
    return true
  })
}

/** Kode singkat pairing untuk sel Papan: bagian sesudah awalan periode (P2701-014 → 014). */
export function shortPairingCode(code: string): string {
  const dash = code.indexOf('-')
  return dash >= 0 && dash < code.length - 1 ? code.slice(dash + 1) : code
}
