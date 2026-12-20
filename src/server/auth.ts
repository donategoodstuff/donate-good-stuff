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

type AuthIdentity = {
  id: string
  email?: string | null
  userMetadata?: Record<string, unknown> | null
}

/**
 * Load the Profile for a Supabase Auth user, creating it on first sight.
 * Emails in BOOTSTRAP_ADMIN_EMAILS start as ADMIN.
 */
export async function ensureProfile(
  identity: AuthIdentity,
): Promise<SessionUser> {
  const existing = await prisma.profile.findUnique({
    where: { id: identity.id },
    select: sessionSelect,
  })
  if (existing) return existing

  const email = String(identity.email ?? '').toLowerCase()
  const meta = identity.userMetadata ?? {}
  return prisma.profile.upsert({
    where: { id: identity.id },
    update: {},
    create: {
      id: identity.id,
      email,
      firstName: typeof meta.first_name === 'string' ? meta.first_name : null,
      lastName: typeof meta.last_name === 'string' ? meta.last_name : null,
      role: serverEnv.bootstrapAdminEmails.includes(email) ? 'ADMIN' : 'USER',
    },
    select: sessionSelect,
  })
}

/**
 * Who is signed in for this request, or null.
 * Verifies the Supabase JWT from the request cookies (getClaims).
 * A DISABLED profile counts as signed out, and its session is cleared.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = supabaseForRequest()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims.sub) return null

  const profile = await ensureProfile({
    id: data.claims.sub,
    email: data.claims.email,
    userMetadata: data.claims.user_metadata,
  })
  if (profile.status === 'DISABLED') {
    await supabase.auth.signOut()
    return null
  }
  return profile
}
