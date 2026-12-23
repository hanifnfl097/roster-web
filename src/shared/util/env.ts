/** Konfigurasi build (VITE_*). Tidak pernah memuat rahasia: isinya terlihat di bundel. */
export const appEnv = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, ''),
  demoHints: import.meta.env.VITE_DEMO_HINTS === 'true',
  version: import.meta.env.VITE_APP_VERSION || 'dev',
}
