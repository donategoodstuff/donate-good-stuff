import { createMiddleware } from '@tanstack/react-start'
import { prisma } from '#/db'
import { serverEnv } from './env'
import { supabaseForRequest } from './supabase'
import type { Profile } from '#/generated/prisma/client'

export type SessionUser = Pick<
  Profile,
  'id' | 'email' | 'firstName' | 'lastName' | 'role' | 'status'
>

const sessionSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  status: true,
} as const

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN',
  ) {
    super(message)
  }
}

/**
 * Who is signed in for this request, or null.
 * Verifies the Supabase JWT (getClaims), then loads or creates the Profile row.
 * A DISABLED profile counts as signed out.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = supabaseForRequest()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims.sub) return null

  const id = data.claims.sub
  const email = String(data.claims.email ?? '').toLowerCase()

  let profile = await prisma.profile.findUnique({
    where: { id },
    select: sessionSelect,
  })
  if (!profile) {
    const meta = (data.claims.user_metadata ?? {}) as Record<string, unknown>
    profile = await prisma.profile.upsert({
      where: { id },
      update: {},
      create: {
        id,
        email,
        firstName: typeof meta.first_name === 'string' ? meta.first_name : null,
        lastName: typeof meta.last_name === 'string' ? meta.last_name : null,
        role: serverEnv.bootstrapAdminEmails.includes(email) ? 'ADMIN' : 'USER',
      },
      select: sessionSelect,
    })
  }

  if (profile.status === 'DISABLED') {
    await supabase.auth.signOut()
    return null
  }
  return profile
}

/** Server-function middleware: requires a signed-in, active user. */
export const requireUser = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const user = await getSessionUser()
    if (!user) throw new AuthError('Sign in required', 'UNAUTHENTICATED')
    return next({ context: { user } })
  },
)

/** Server-function middleware: requires a platform admin. */
export const requireAdmin = createMiddleware({ type: 'function' })
  .middleware([requireUser])
  .server(async ({ next, context }) => {
    if (context.user.role !== 'ADMIN') {
      throw new AuthError('Admins only', 'FORBIDDEN')
    }
    return next()
  })
