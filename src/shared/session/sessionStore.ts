import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { MeResponse, Role } from '@/api/types'

export type SessionStatus = 'unknown' | 'restoring' | 'authenticated' | 'anonymous'

/**
 * Keadaan sesi di memori (PRD frontend 7). Access token tidak dipersistenkan;
 * refresh token dikelola SessionService di sessionStorage, bukan di sini.
 */
export const useSessionStore = defineStore('session', () => {
  const accessToken = shallowRef<string | null>(null)
  const user = ref<MeResponse | null>(null)
  const status = ref<SessionStatus>('unknown')

  const role = computed<Role | null>(() => user.value?.role ?? null)
  const isAuthenticated = computed(() => status.value === 'authenticated' && !!accessToken.value)

  function setTokens(token: string, nextUser?: MeResponse | null): void {
    accessToken.value = token
    if (nextUser) user.value = nextUser
    status.value = 'authenticated'
  }

  function setUser(nextUser: MeResponse): void {
    user.value = nextUser
  }

  function markRestoring(): void {
    status.value = 'restoring'
  }

  function clear(): void {
    accessToken.value = null
    user.value = null
    status.value = 'anonymous'
  }

  return {
    accessToken,
    user,
    status,
    role,
    isAuthenticated,
    setTokens,
    setUser,
    markRestoring,
    clear,
  }
})

export type SessionStore = ReturnType<typeof useSessionStore>
