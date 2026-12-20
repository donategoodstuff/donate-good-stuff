import { existsSync } from 'node:fs'

export function getDatabaseUrl() {
  // Local dev: Vite does not put .env into process.env, so load it here.
  if (
    !process.env.DATABASE_URL &&
    process.env.NODE_ENV !== 'production' &&
    existsSync('.env')
  ) {
    process.loadEnvFile('.env')
  }
  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required')
  }

  return databaseUrl
}
