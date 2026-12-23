import { request } from '@playwright/test'
import { e2eEnv } from './support/env'

/** Menunggu backend sehat sebelum skenario berjalan. */
export default async function globalSetup(): Promise<void> {
  const api = await request.newContext({ baseURL: e2eEnv.apiUrl() })
  try {
    const deadline = Date.now() + 180_000
    for (;;) {
      const health = await api.get('/actuator/health').catch(() => null)
      if (health?.ok()) return
      if (Date.now() > deadline) throw new Error(`Backend E2E tidak sehat di ${e2eEnv.apiUrl()}`)
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }
  } finally {
    await api.dispose()
  }
}
