import type { Role, UserResponse } from '@/api/types'
import { isPast } from '@/shared/util/time'

/** Batas kolom dari kontrak CreateUserRequest. */
export const PASSWORD_MIN = 10
export const PASSWORD_MAX = 128
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,60}$/

/** crewMemberId wajib untuk CREW dan harus kosong untuk peran lain (kontrak). */
export function needsCrewMember(role: Role | null | undefined): boolean {
  return role === 'CREW'
}

export type UserState = 'ENABLED' | 'DISABLED' | 'LOCKED'

/** Status tampilan: terkunci selama lockedUntil belum lewat, selain itu aktif atau nonaktif. */
export function userState(user: Pick<UserResponse, 'enabled' | 'lockedUntil'>): UserState {
  if (user.lockedUntil && !isPast(user.lockedUntil)) return 'LOCKED'
  return user.enabled === false ? 'DISABLED' : 'ENABLED'
}
