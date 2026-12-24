import { enableAutoUnmount } from '@vue/test-utils'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { setClockForTests } from '@/shared/util/clock'
import { server } from './msw/server'

beforeAll(async () => {
  // Fitur yang dimuat malas oleh router ditransformasi sekali di sini, supaya navigasi di tes
  // tidak melebihi batas tunggu vi.waitFor saat pertama kali memuat modulnya.
  await Promise.all([
    import('@/features/roster'),
    import('@/features/periods'),
    import('@/features/leave'),
    import('@/features/swaps'),
    import('@/features/solver'),
  ])
  // Tes tidak boleh memanggil jaringan sungguhan (PRD frontend 19).
  server.listen({ onUnhandledFrame: 'error' })
  // jsdom tidak mengimplementasikan scrollTo; Vue Router memanggilnya saat berpindah rute.
  window.scrollTo = () => undefined
  // jsdom tidak punya ResizeObserver; DataTable dan Tabs PrimeVue memakainya untuk tata letak.
  globalThis.ResizeObserver ??= class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
})

afterEach(() => {
  server.resetHandlers()
  window.sessionStorage.clear()
  window.localStorage.clear()
  setClockForTests(null)
  document.body.innerHTML = ''
})

// Komponen yang di-mount dilepas setelah tiap tes, supaya dialog teleport tidak tertinggal.
// Didaftarkan sesudah pembersihan di atas karena hook after berjalan terbalik (yang ini lebih dulu).
enableAutoUnmount(afterEach)

afterAll(() => {
  server.close()
})
