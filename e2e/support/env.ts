/** Nilai E2E dari lingkungan; kata sandi tidak pernah ditulis di repo (PRD frontend 19). */
function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Variabel lingkungan ${name} belum diisi (lihat .env.example)`)
  return value
}

export const e2eEnv = {
  apiUrl: () => required('E2E_API_URL'),
  adminUser: () => process.env.E2E_ADMIN_USER ?? 'admin',
  adminPassword: () => required('E2E_ADMIN_PASSWORD'),
  demoPassword: () => required('E2E_DEMO_PASSWORD'),
}
