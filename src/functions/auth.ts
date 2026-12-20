import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { prisma } from '#/db'
import { getSessionUser, requireUser } from '#/server/auth'
import { serverEnv } from '#/server/env'
import { supabaseForRequest } from '#/server/supabase'

const email = z.string().trim().toLowerCase().email()
const password = z.string().min(8, 'Use at least 8 characters').max(72)

/** Current user for route guards and the header. Null when signed out. */
export const fetchSessionUser = createServerFn({ method: 'GET' }).handler(() =>
  getSessionUser(),
)

export const signIn = createServerFn({ method: 'POST' })
  .validator((input: unknown) =>
    z.object({ email, password: z.string().min(1) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { error } = await supabaseForRequest().auth.signInWithPassword(data)
    if (error) return { ok: false as const, error: 'Email or password is wrong.' }
    const user = await getSessionUser()
    if (!user) return { ok: false as const, error: 'This account is disabled.' }
    return { ok: true as const }
  })

export const signUp = createServerFn({ method: 'POST' })
  .validator((input: unknown) =>
    z
      .object({
        email,
        password,
        firstName: z.string().trim().min(1).max(100),
        lastName: z.string().trim().max(100).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { data: result, error } = await supabaseForRequest().auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: `${serverEnv.appUrl}/auth/callback?next=/account`,
        data: { first_name: data.firstName, last_name: data.lastName ?? null },
      },
    })
    if (error) return { ok: false as const, error: error.message }
    // With email confirmation on, there is no session until the link is clicked.
    return { ok: true as const, needsConfirmation: !result.session }
  })

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  await supabaseForRequest().auth.signOut()
  return { ok: true as const }
})

export const requestPasswordReset = createServerFn({ method: 'POST' })
  .validator((input: unknown) => z.object({ email }).parse(input))
  .handler(async ({ data }) => {
    await supabaseForRequest().auth.resetPasswordForEmail(data.email, {
      redirectTo: `${serverEnv.appUrl}/auth/callback?next=/reset-password`,
    })
    // Same answer whether or not the account exists.
    return { ok: true as const }
  })

export const updatePassword = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) => z.object({ password }).parse(input))
  .handler(async ({ data }) => {
    const { error } = await supabaseForRequest().auth.updateUser({
      password: data.password,
    })
    if (error) return { ok: false as const, error: error.message }
    return { ok: true as const }
  })

export const updateProfile = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) =>
    z
      .object({
        firstName: z.string().trim().min(1).max(100),
        lastName: z.string().trim().max(100),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await prisma.profile.update({
      where: { id: context.user.id },
      data: { firstName: data.firstName, lastName: data.lastName || null },
    })
    return { ok: true as const }
  })
