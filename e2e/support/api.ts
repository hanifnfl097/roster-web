import { request } from '@playwright/test'
import { e2eEnv } from './env'

/**
 * Mengembalikan data demo ke keadaan seed lewat POST /admin/demo-data/reset (hanya lingkungan demo),
 * sehingga skenario tidak bergantung urutan (PRD frontend 19).
 */
export async function resetDemoData(): Promise<void> {
  const api = await request.newContext({ baseURL: e2eEnv.apiUrl() })
  try {
    const login = await api.post('/api/v1/auth/login', {
      data: { username: e2eEnv.adminUser(), password: e2eEnv.adminPassword() },
    })
    if (!login.ok()) throw new Error(`Login admin E2E gagal: ${login.status()}`)
    const { accessToken } = (await login.json()) as { accessToken: string }
    const reset = await api.post('/api/v1/admin/demo-data/reset', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (reset.status() !== 204) throw new Error(`Reset data demo gagal: ${reset.status()}`)
  } finally {
    await api.dispose()
  }
}
