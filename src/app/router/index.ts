import { createRouter, createWebHistory, type RouterHistory } from 'vue-router'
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

export function createAppRouter(deps: RouterDeps) {
  const router = createRouter({
    history: deps.history ?? createWebHistory(import.meta.env.BASE_URL),
    routes,
    scrollBehavior: () => ({ top: 0 }),
  })

  router.beforeEach(async (to) => {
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
