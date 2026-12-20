import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import {
  getCookies,
  setCookie,
  setResponseHeader,
} from '@tanstack/react-start/server'
import { serverEnv } from './env'

/**
 * Supabase client bound to the current request's auth cookies.
 * Use inside server functions and server routes only.
 */
export function supabaseForRequest() {
  return createServerClient(
    serverEnv.supabaseUrl,
    serverEnv.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return Object.entries(getCookies()).map(([name, value]) => ({
            name,
            value,
          }))
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value, options } of cookiesToSet) {
            setCookie(name, value, options)
          }
          for (const [name, value] of Object.entries(headers)) {
            setResponseHeader(name, value)
          }
        },
      },
    },
  )
}

/**
 * Admin client with the secret key. Bypasses RLS and can manage auth users.
 * Server-only. Never return it, or anything built from its key, to the browser.
 */
export function supabaseAdmin() {
  return createClient(serverEnv.supabaseUrl, serverEnv.supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
