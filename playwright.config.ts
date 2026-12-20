import { defineConfig } from '@playwright/test'

// Smoke test of the core loop against local Supabase (`supabase start`,
// `pnpm env:local`, migrations and seed applied). Run: `pnpm test:e2e`.
const PORT = 3011
const BASE_URL = `http://localhost:${PORT}`

export const E2E_ADMIN_EMAIL = 'e2e-admin@example.com'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    // Uses the installed Google Chrome, so no Playwright browser download.
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `pnpm exec vite dev --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      APP_URL: BASE_URL,
      // The e2e admin becomes ADMIN on first sign-in.
      BOOTSTRAP_ADMIN_EMAILS: E2E_ADMIN_EMAIL,
    },
  },
})
