import type {
  AbsenceResponse,
  AbsenceType,
  CredentialType,
  CrewStatus,
  Position,
  RoleGroup,
} from '@/api/types'
import type { Tone } from '@/shared/util/statusLabels'

/** Kelompok kru dan posisinya (PRD backend bagian 5: posisi harus sesuai kelompok). */
export const ROLE_GROUPS: readonly RoleGroup[] = ['COCKPIT', 'CABIN']
const POSITIONS_BY_GROUP: Readonly<Record<RoleGroup, readonly Position[]>> = {
  COCKPIT: ['CAPTAIN', 'FIRST_OFFICER'],
  CABIN: ['PURSER', 'FLIGHT_ATTENDANT'],
}

/** Posisi yang boleh dipilih untuk satu kelompok; semua posisi bila kelompok belum dipilih. */
export function positionsFor(group: RoleGroup | null | undefined): readonly Position[] {
  return group
    ? POSITIONS_BY_GROUP[group]
    : [...POSITIONS_BY_GROUP.COCKPIT, ...POSITIONS_BY_GROUP.CABIN]
}

export function groupOf(position: Position | null | undefined): RoleGroup | null {
  if (!position) return null
  return ROLE_GROUPS.find((group) => POSITIONS_BY_GROUP[group].includes(position)) ?? null
}

export const CREW_STATUSES: readonly CrewStatus[] = ['ACTIVE', 'INACTIVE']
export const CREDENTIAL_TYPES: readonly CredentialType[] = [
  'LICENSE',
  'MEDICAL',
  'RECURRENT_TRAINING',
  'SEP_TRAINING',
]
/** Absensi manual boleh berjenis apa saja, termasuk sakit (dicatat scheduler). */
export const ABSENCE_TYPES: readonly AbsenceType[] = ['ANNUAL_LEAVE', 'SICK', 'TRAINING', 'OTHER']

/**
 * Batas tampilan "segera kedaluwarsa" pada tab Kredensial (PRD frontend 13). Hanya nada warna;
 * pelanggaran kredensial ditentukan backend.
 */
export const CREDENTIAL_WARN_DAYS = 30

export function credentialTone(daysUntilExpiry: number | null | undefined): Tone {
  if (daysUntilExpiry == null) return 'neutral'
  if (daysUntilExpiry < 0) return 'error'
  if (daysUntilExpiry <= CREDENTIAL_WARN_DAYS) return 'warning'
  return 'success'
}

/** Absensi dari cuti yang disetujui tidak dihapus lewat tab Absensi (PRD frontend 13). */
export function isFromLeave(absence: Pick<AbsenceResponse, 'leaveRequestId'>): boolean {
  return Boolean(absence.leaveRequestId)
}

export const CREW_TABS = [
  'profile',
  'qualifications',
  'credentials',
  'absences',
  'schedule',
] as const
export type CrewTab = (typeof CREW_TABS)[number]

/** Panjang maksimal kolom teks dari kontrak (CrewMemberRequest, CredentialRequest, AbsenceRequest). */
export const CREW_LIMITS = { employeeNo: 12, fullName: 120, referenceNo: 40, note: 200 } as const

/** Kunci i18n ditulis lengkap agar pemeriksa i18n dapat melacaknya. */
export const ROLE_GROUP_LABEL_KEYS: Readonly<Record<RoleGroup, string>> = {
  COCKPIT: 'crew.roleGroup.COCKPIT',
  CABIN: 'crew.roleGroup.CABIN',
}
export const CREW_STATUS_LABEL_KEYS: Readonly<Record<CrewStatus, string>> = {
  ACTIVE: 'status.crew.ACTIVE',
  INACTIVE: 'status.crew.INACTIVE',
}
export const CREDENTIAL_LABEL_KEYS: Readonly<Record<CredentialType, string>> = {
  LICENSE: 'crew.credentialType.LICENSE',
  MEDICAL: 'crew.credentialType.MEDICAL',
  RECURRENT_TRAINING: 'crew.credentialType.RECURRENT_TRAINING',
  SEP_TRAINING: 'crew.credentialType.SEP_TRAINING',
}
