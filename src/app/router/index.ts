import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
  type RouterHistory,
} from 'vue-router'
import type { SessionStore } from '@/shared/session'
import { decideNavigation } from './guards'
import { routes } from './routes'

export interface RouterDeps {
  store: SessionStore
  /** Selesai saat sesi dari sessionStorage sudah dipulihkan (atau dipastikan tidak ada). */
  sessionReady: Promise<void>
  history?: RouterHistory
  setTitle?: (titleKey: string) => void
}

/**
 * Memulai unduhan komponen rute yang dimuat malas tanpa menunggu pemulihan sesi. vue-router baru
 * memuatnya setelah semua beforeEach selesai, sehingga pada muat ulang /me chunk rute menunggu
 * refresh dan /auth/me (dua RTT). import() di-cache peramban: pemanggilan ulang oleh router tidak
 * mengunduh lagi. Komponen biasa (objek SFC) dilewati.
 */
export function preloadRouteComponents(to: Pick<RouteLocationNormalized, 'matched'>): void {
  for (const record of to.matched) {
    for (const component of Object.values(record.components ?? {})) {
      const lazy =
        typeof component === 'function' &&
        !('__vccOpts' in component) &&
        !('props' in component) &&
        !('displayName' in component)
      if (lazy) void Promise.resolve((component as () => unknown)()).catch(() => undefined)
    }
  }
}

export function createAppRouter(deps: RouterDeps) {
  const router = createRouter({
    history: deps.history ?? createWebHistory(import.meta.env.BASE_URL),
    routes,
    scrollBehavior: () => ({ top: 0 }),
  })

  router.beforeEach(async (to) => {
    preloadRouteComponents(to)
    await deps.sessionReady
    return decideNavigation(to, {
      isAuthenticated: deps.store.isAuthenticated,
      role: deps.store.role,
    })
  })

  router.afterEach((to) => {
    deps.setTitle?.(to.meta.titleKey)
  })

  return router
}
