import { existsSync } from 'node:fs'

// Server-only configuration. Never import this from client code.
// In local dev, load .env into process.env (Vite only exposes VITE_* vars to
// import.meta.env). On Vercel the variables are set in the project settings.
let loaded = false
function load() {
  if (loaded) return
  loaded = true
  if (process.env.NODE_ENV !== 'production' && existsSync('.env')) {
    process.loadEnvFile('.env')
  }
}

function required(name: string): string {
  load()
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable ${name}`)
  return value
}

export const serverEnv = {
  get supabaseUrl() {
    return required('SUPABASE_URL')
  },
  get supabasePublishableKey() {
    return required('SUPABASE_PUBLISHABLE_KEY')
  },
  get supabaseSecretKey() {
    return required('SUPABASE_SECRET_KEY')
  },
  get appUrl() {
    load()
    return process.env.APP_URL ?? 'http://localhost:3000'
  },
  get bootstrapAdminEmails(): Array<string> {
    load()
    return (process.env.BOOTSTRAP_ADMIN_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  },
}
