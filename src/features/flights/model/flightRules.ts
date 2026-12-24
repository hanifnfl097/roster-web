import type { FlightResponse, FlightStatus, PeriodResponse } from '@/api/types'

export const FLIGHT_STATUSES: readonly FlightStatus[] = ['SCHEDULED', 'CANCELLED']
export const FLIGHT_STATUS_LABEL_KEYS: Readonly<Record<FlightStatus, string>> = {
  SCHEDULED: 'flights.status.SCHEDULED',
  CANCELLED: 'flights.status.CANCELLED',
}
/** Batas kolom dari kontrak FlightRequest. */
export const FLIGHT_NO_MAX = 8
export const FLIGHT_NO_PATTERN = /^[A-Z0-9]+$/

/** Aksi tulis penerbangan hanya pada periode DRAFT (PRD frontend 13). */
export function isEditablePeriod(
  period: Pick<PeriodResponse, 'status'> | null | undefined,
): boolean {
  return period?.status === 'DRAFT'
}

/** Penerbangan hanya dapat dihapus selama belum masuk pairing. */
export function canDeleteFlight(flight: Pick<FlightResponse, 'pairingId'>): boolean {
  return !flight.pairingId
}

/**
 * Periode bawaan layar penerbangan: DRAFT terbaru bila ada (tempat data disusun), selain itu
 * periode terbaru.
 */
export function defaultPeriodId(periods: readonly PeriodResponse[]): string | null {
  const sorted = [...periods].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? ''))
  return (sorted.find((p) => p.status === 'DRAFT') ?? sorted[0])?.id ?? null
}
