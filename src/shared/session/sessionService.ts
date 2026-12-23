import type { AuthApi } from '@/api/apis'
import { ApiError } from '@/api/errors'
import type { MeResponse, TokenResponse } from '@/api/types'
import type { SessionStore } from './sessionStore'

/** Kunci refresh token di sessionStorage (PRD frontend 7). */
export const REFRESH_TOKEN_KEY = 'roster.refresh'
/** Refresh terjadwal dijalankan sekian detik sebelum access token kedaluwarsa. */
export const REFRESH_LEAD_SECONDS = 60

type RefreshOutcome = 'ok' | 'rejected' | 'network'

export interface VisibilitySource {
  isVisible(): boolean
  onBecameVisible(listener: () => void): () => void
}

export interface SessionServiceDeps {
  auth: AuthApi
  store: SessionStore
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  /** Dipanggil saat sesi berakhir karena refresh ditolak (bukan saat keluar sendiri). */
  onExpired: () => void
  /** Dipanggil setiap sesi lokal dihapus (keluar atau berakhir), misalnya membersihkan cache. */
  onCleared?: () => void
  visibility?: VisibilitySource
}

export function documentVisibility(doc: Document = document): VisibilitySource {
  return {
    isVisible: () => doc.visibilityState === 'visible',
    onBecameVisible(listener) {
      const handler = (): void => {
        if (doc.visibilityState === 'visible') listener()
      }
      doc.addEventListener('visibilitychange', handler)
      return () => doc.removeEventListener('visibilitychange', handler)
    },
  }
}

/**
 * Alur sesi PRD frontend 7: masuk, pulihkan saat aplikasi dimulai, refresh terjadwal,
 * refresh karena 401, dan keluar. Semua refresh lewat satu Promise bersama (single-flight)
 * karena memutar refresh token yang sudah dipakai mencabut seluruh rantai sesi di backend.
 */
export class SessionService {
  private inflight: Promise<RefreshOutcome> | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private stopVisibilityWatch: (() => void) | null = null

  constructor(private readonly deps: SessionServiceDeps) {}

  get accessToken(): string | null {
    return this.deps.store.accessToken
  }

  hasStoredSession(): boolean {
    return !!this.deps.storage.getItem(REFRESH_TOKEN_KEY)
  }

  async login(username: string, password: string): Promise<MeResponse> {
    const tokens = await this.deps.auth.login({ username, password })
    this.apply(tokens)
    if (!tokens.user?.role) {
      const me = await this.deps.auth.me()
      this.deps.store.setUser(me)
      return me
    }
    return tokens.user
  }

  /** Mulai aplikasi: bila ada refresh token, refresh lalu /auth/me; bila gagal, tampilkan login. */
  async restore(): Promise<void> {
    if (!this.hasStoredSession()) {
      this.deps.store.clear()
      return
    }
    this.deps.store.markRestoring()
    const outcome = await this.refreshOnce()
    if (outcome !== 'ok') {
      this.clearLocal()
      return
    }
    try {
      this.deps.store.setUser(await this.deps.auth.me())
    } catch {
      this.clearLocal()
    }
  }

  /** Dipakai middleware klien pada 401 UNAUTHENTICATED. */
  async refreshAfterUnauthorized(): Promise<boolean> {
    const outcome = await this.refreshOnce()
    if (outcome === 'rejected') this.expire()
    return outcome === 'ok'
  }

  async logout(): Promise<void> {
    const refreshToken = this.deps.storage.getItem(REFRESH_TOKEN_KEY)
    try {
      if (refreshToken) await this.deps.auth.logout(refreshToken)
    } catch {
      // Keluar tetap menghapus sesi lokal apa pun hasil dari backend.
    } finally {
      this.clearLocal()
    }
  }

  /** Single-flight: pemanggil bersamaan menunggu Promise yang sama. */
  private refreshOnce(): Promise<RefreshOutcome> {
    if (!this.inflight) {
      this.inflight = this.doRefresh().finally(() => {
        this.inflight = null
      })
    }
    return this.inflight
  }

  private async doRefresh(): Promise<RefreshOutcome> {
    const refreshToken = this.deps.storage.getItem(REFRESH_TOKEN_KEY)
    if (!refreshToken) return 'rejected'
    try {
      this.apply(await this.deps.auth.refresh(refreshToken))
      return 'ok'
    } catch (error) {
      return error instanceof ApiError && (error.isNetwork || error.isServer)
        ? 'network'
        : 'rejected'
    }
  }

  /** Pasangan token baru ditulis sebelum Promise refresh selesai. */
  private apply(tokens: TokenResponse): void {
    if (!tokens.accessToken || !tokens.refreshToken) {
      throw new ApiError({ status: 0, code: 'MALFORMED_TOKEN_RESPONSE', message: '' })
    }
    this.deps.storage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
    this.deps.store.setTokens(tokens.accessToken, tokens.user ?? null)
    this.schedule(tokens.expiresInSeconds ?? 0)
  }

  private schedule(expiresInSeconds: number): void {
    this.cancelSchedule()
    const delayMs = Math.max(0, expiresInSeconds - REFRESH_LEAD_SECONDS) * 1000
    this.timer = setTimeout(() => this.onTimer(), delayMs)
  }

  private onTimer(): void {
    this.timer = null
    const visibility = this.deps.visibility
    if (!visibility || visibility.isVisible()) {
      void this.refreshScheduled()
      return
    }
    this.stopVisibilityWatch = visibility.onBecameVisible(() => {
      this.stopVisibilityWatch?.()
      this.stopVisibilityWatch = null
      void this.refreshScheduled()
    })
  }

  private async refreshScheduled(): Promise<void> {
    if (!this.deps.store.isAuthenticated) return
    const outcome = await this.refreshOnce()
    if (outcome === 'rejected') this.expire()
  }

  private cancelSchedule(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.stopVisibilityWatch?.()
    this.stopVisibilityWatch = null
  }

  private expire(): void {
    if (this.deps.store.status === 'anonymous') return
    this.clearLocal()
    this.deps.onExpired()
  }

  private clearLocal(): void {
    this.cancelSchedule()
    this.deps.storage.removeItem(REFRESH_TOKEN_KEY)
    this.deps.store.clear()
    this.deps.onCleared?.()
  }
}
