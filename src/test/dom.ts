import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { vi } from 'vitest'
import type { MeResponse } from '@/api/types'
import type { Role } from '@/shared/util/permissions'
import { createTestApp, type TestApp } from './app'
import { makeMe, makeTokens } from './factories'
import { API } from './msw/handlers'
import { server } from './msw/server'

/** Aplikasi tes dengan sesi aktif untuk peran tertentu. */
export async function signedInApp(
  role: Role = 'SCHEDULER',
  me: Partial<MeResponse> = {},
): Promise<TestApp> {
  server.use(
    http.post(`${API}/api/v1/auth/login`, () =>
      HttpResponse.json(makeTokens({ user: makeMe({ role, ...me }) })),
    ),
  )
  const app = createTestApp()
  await app.session.login('user', 'pw')
  return app
}

/** Dialog PrimeVue dirender lewat teleport ke body; cari elemennya dari document. */
export function bodyButton(name: string | RegExp): HTMLButtonElement | undefined {
  return [...document.body.querySelectorAll('button')].find((b) => {
    const label = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()
    return typeof name === 'string' ? label === name : name.test(label)
  })
}

export function dialogByTitle(title: string): HTMLElement | undefined {
  return [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')].find((d) =>
    d.textContent?.includes(title),
  )
}

export async function clickBody(name: string | RegExp): Promise<void> {
  const button = bodyButton(name)
  if (!button) throw new Error(`Tombol ${String(name)} tidak ditemukan`)
  button.click()
  await flushPromises()
}

/** Menunggu sampai kondisi DOM terpenuhi (permintaan MSW dan render Vue bersifat asinkron). */
export async function until(check: () => unknown, timeout = 1000): Promise<void> {
  await vi.waitFor(
    () => {
      if (!check()) throw new Error('belum')
    },
    { timeout },
  )
  await flushPromises()
}
