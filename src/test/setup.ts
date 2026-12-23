import { afterAll, afterEach, beforeAll } from 'vitest'
import { setClockForTests } from '@/shared/util/clock'
import { server } from './msw/server'

beforeAll(() => {
  // Tes tidak boleh memanggil jaringan sungguhan (PRD frontend 19).
  server.listen({ onUnhandledFrame: 'error' })
  // jsdom tidak mengimplementasikan scrollTo; Vue Router memanggilnya saat berpindah rute.
  window.scrollTo = () => undefined
})

afterEach(() => {
  server.resetHandlers()
  window.sessionStorage.clear()
  window.localStorage.clear()
  setClockForTests(null)
  document.body.innerHTML = ''
})

afterAll(() => {
  server.close()
})
