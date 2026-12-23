import { inject, type App, type InjectionKey } from 'vue'
import type { SessionService } from './sessionService'

export { useSessionStore, type SessionStore, type SessionStatus } from './sessionStore'
export {
  SessionService,
  REFRESH_TOKEN_KEY,
  REFRESH_LEAD_SECONDS,
  documentVisibility,
  type SessionServiceDeps,
  type VisibilitySource,
} from './sessionService'

export const SESSION_KEY: InjectionKey<SessionService> = Symbol('session')

export function provideSession(app: App, session: SessionService): void {
  app.provide(SESSION_KEY, session)
}

export function useSession(): SessionService {
  const session = inject(SESSION_KEY)
  if (!session) throw new Error('useSession() dipanggil tanpa provideSession()')
  return session
}
