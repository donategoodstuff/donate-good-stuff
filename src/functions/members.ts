import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { prisma } from '#/db'
import { serverEnv } from '#/server/env'
import {
  acceptInvite,
  createInvite,
  listMembers,
  lookupInvite,
  removeMember,
  revokeInvite,
} from '#/server/invitations'
import { requireUser } from '#/server/middleware'
import { ValidationError } from '#/server/org-management'

const slug = z.string().trim().min(1).max(200)
const token = z.string().trim().min(20).max(200)

async function asResult<T>(fn: () => Promise<T>) {
  try {
    return { ok: true as const, value: await fn() }
  } catch (e) {
    if (e instanceof ValidationError)
      return { ok: false as const, error: e.message }
    throw e
  }
}

export const getMembers = createServerFn({ method: 'GET' })
  .middleware([requireUser])
  .validator((input: unknown) => z.object({ slug }).parse(input))
  .handler(({ data, context }) => listMembers(prisma, context.user, data.slug))

/**
 * Create an invite link. Until Resend is set up, the owner copies the link
 * and sends it themselves; the link is shown once and never stored.
 */
export const inviteMember = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) =>
    z
      .object({
        slug,
        email: z.string().trim().toLowerCase().email('Enter a valid email'),
      })
      .parse(input),
  )
  .handler(({ data, context }) =>
    asResult(async () => {
      const invite = await createInvite(
        prisma,
        context.user,
        data.slug,
        data.email,
      )
      return {
        email: invite.email,
        url: `${serverEnv.appUrl}/invite/${invite.token}`,
      }
    }),
  )

export const revokeMemberInvite = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) =>
    z.object({ inviteId: z.string().uuid() }).parse(input),
  )
  .handler(({ data, context }) =>
    asResult(() => revokeInvite(prisma, context.user, data.inviteId)),
  )

export const removeOrgMember = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) =>
    z.object({ slug, userId: z.string().uuid() }).parse(input),
  )
  .handler(({ data, context }) =>
    asResult(() => removeMember(prisma, context.user, data.slug, data.userId)),
  )

/** Public: what an invite link is for. Needs no sign-in. */
export const getInvite = createServerFn({ method: 'GET' })
  .validator((input: unknown) => z.object({ token }).parse(input))
  .handler(({ data }) => lookupInvite(prisma, data.token))

export const acceptMemberInvite = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) => z.object({ token }).parse(input))
  .handler(({ data, context }) =>
    asResult(() => acceptInvite(prisma, context.user, data.token)),
  )
