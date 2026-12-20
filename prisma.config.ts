import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// Prisma 7 does not load .env on its own. Load it when present (local dev);
// in CI and on Vercel the variables come from the environment.
if (existsSync('.env')) process.loadEnvFile('.env')

export default defineConfig({
  schema: './prisma/schema.prisma',
  migrations: {
    path: './prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Empty is fine for `prisma generate` (e.g. postinstall on Vercel).
    url: process.env.DATABASE_URL ?? '',
  },
})
