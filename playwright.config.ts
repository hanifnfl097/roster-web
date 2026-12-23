import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Lokal: rahasia stack E2E dibaca dari e2e/.env.e2e (tidak di-commit). Di CI dari secrets.
if (!process.env.E2E_DEMO_PASSWORD && existsSync('e2e/.env.e2e')) {
  process.loadEnvFile('e2e/.env.e2e')
  process.env.E2E_DEMO_PASSWORD ??= process.env.ROSTER_DEMO_PASSWORD
  process.env.E2E_ADMIN_PASSWORD ??= process.env.ROSTER_DEMO_PASSWORD
}

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173'
const apiURL = process.env.E2E_API_URL ?? 'http://localhost:8095'
process.env.E2E_API_URL = apiURL

export default defineConfig({
  testDir: 'e2e/tests',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'pnpm dev',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        env: { VITE_DEV_PROXY_TARGET: apiURL, VITE_DEMO_HINTS: 'true' },
        timeout: 60_000,
      },
})
