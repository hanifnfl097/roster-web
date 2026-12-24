import type { AbsenceType, Position } from '@/api/types'

/** Urutan posisi di Papan kru dan panel slot (PRD frontend 11). */
export const POSITION_ORDER: readonly Position[] = [
  'CAPTAIN',
  'FIRST_OFFICER',
  'PURSER',
  'FLIGHT_ATTENDANT',
]

export function positionRank(position: string | undefined): number {
  const index = POSITION_ORDER.indexOf(position as Position)
  return index < 0 ? POSITION_ORDER.length : index
}

/** Kunci i18n ditulis lengkap agar pemeriksa i18n dapat melacaknya. */
export const POSITION_LABEL_KEYS: Readonly<Record<Position, string>> = {
  CAPTAIN: 'domain.position.CAPTAIN',
  FIRST_OFFICER: 'domain.position.FIRST_OFFICER',
  PURSER: 'domain.position.PURSER',
  FLIGHT_ATTENDANT: 'domain.position.FLIGHT_ATTENDANT',
}

export const ABSENCE_LABEL_KEYS: Readonly<Record<AbsenceType, string>> = {
  ANNUAL_LEAVE: 'domain.absence.ANNUAL_LEAVE',
  SICK: 'domain.absence.SICK',
  TRAINING: 'domain.absence.TRAINING',
  OTHER: 'domain.absence.OTHER',
}

export const ABSENCE_SHORT_KEYS: Readonly<Record<AbsenceType, string>> = {
  ANNUAL_LEAVE: 'domain.absenceShort.ANNUAL_LEAVE',
  SICK: 'domain.absenceShort.SICK',
  TRAINING: 'domain.absenceShort.TRAINING',
  OTHER: 'domain.absenceShort.OTHER',
}

/** Kunci label jenis absensi atau cuti; null bila nilai tidak dikenal. */
export function absenceLabelKey(type: string | null | undefined): string | null {
  return type && type in ABSENCE_LABEL_KEYS ? ABSENCE_LABEL_KEYS[type as AbsenceType] : null
}

/** Kunci label posisi; null bila nilai tidak dikenal. */
export function positionLabelKey(position: string | null | undefined): string | null {
  return position && position in POSITION_LABEL_KEYS
    ? POSITION_LABEL_KEYS[position as Position]
    : null
}
