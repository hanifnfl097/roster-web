import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import type { Role } from '@/shared/util/permissions'
import { afterLoginTarget, homeRouteFor } from '@/shared/util/homeRoute'
import { isUuid } from '@/shared/util/uuid'

export interface SessionView {
  isAuthenticated: boolean
  role: Role | null
}

export { afterLoginTarget, homeRouteFor }

type Target = Pick<RouteLocationNormalized, 'name' | 'meta' | 'params' | 'fullPath' | 'query'>

/**
 * Keputusan penjaga global, murni agar mudah diuji: true untuk lanjut, atau lokasi pengalihan.
 * Menyembunyikan rute bukan keamanan; backend tetap menolak dengan 403 atau 404.
 */
export function decideNavigation(to: Target, session: SessionView): true | RouteLocationRaw {
  if (to.name === 'login') {
    return session.isAuthenticated ? afterLoginTarget(to.query.redirect, session.role) : true
  }
  if (to.meta.public) return true
  if (!session.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.name === 'home') return homeRouteFor(session.role)
  const roles = to.meta.roles
  if (roles && (!session.role || !roles.includes(session.role))) return { name: 'forbidden' }
  for (const [key, value] of Object.entries(to.params)) {
    if (key.endsWith('Id') && !isUuid(value)) {
      return { name: 'not-found' }
    }
  }
  return true
}
