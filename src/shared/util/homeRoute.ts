import type { RouteLocationRaw } from 'vue-router'
import type { Role } from './permissions'
import { safeRedirect } from './redirect'

/** Halaman awal: SCHEDULER dan ADMIN ke /roster, CREW ke /me (PRD frontend 7). */
export function homeRouteFor(role: Role | null): RouteLocationRaw {
  return role === 'CREW' ? { name: 'me' } : { name: 'roster' }
}

/** Tujuan sesudah masuk: ?redirect= yang aman, selain itu halaman awal peran. */
export function afterLoginTarget(redirect: unknown, role: Role | null): RouteLocationRaw {
  return safeRedirect(redirect) ?? homeRouteFor(role)
}
