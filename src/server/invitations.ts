import { createHash, randomBytes } from 'node:crypto'
import { AuthError } from './middleware'
import { ValidationError, assertCanManage } from './org-management'
import type { Prisma, PrismaClient } from '#/generated/prisma/client'
import type { SessionUser } from './auth'

type Db = PrismaClient | Prisma.TransactionClient
type Actor = Pick<SessionUser, 'id' | 'role'>

export const INVITE_DAYS = 14

/** Only the hash is stored; the raw token lives in the link alone. */
export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function newToken() {
  return randomBytes(32).toString('base64url')
}

/** Owners and platform admins may change who is in an org. */
async function assertCanAdminister(db: Db, actor: Actor, slug: string) {
  const access = await assertCanManage(db, actor, slug)
  if (access.role === 'MEMBER') {
    throw new AuthError('Only owners can change members.', 'FORBIDDEN')
  }
  return access
}

/** Members and open invites. Any member can see them. */
export async function listMembers(db: Db, actor: Actor, slug: string) {
  const access = await assertCanManage(db, actor, slug)
  const [members, invites] = await Promise.all([
    db.membership.findMany({
      where: { organizationId: access.id },
      orderBy: { createdAt: 'asc' },
      select: {
        role: true,
        createdAt: true,
        user: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    }),
    db.invitation.findMany({
      where: {
        organizationId: access.id,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        expiresAt: true,
      },
    }),
  ])
  return {
    canAdminister: access.role !== 'MEMBER',
    members: members.map((m) => ({
      ...m.user,
      role: m.role,
      createdAt: m.createdAt.toISOString(),
    })),
    invites: invites.map((i) => ({
      ...i,
      createdAt: i.createdAt.toISOString(),
      expiresAt: i.expiresAt.toISOString(),
    })),
  }
}

/**
 * Create an invite and return its raw token. Replaces any open invite for
 * the same email. The caller builds the link and, later, emails it.
 */
export async function createInvite(
  db: Db,
  actor: Actor,
  slug: string,
  email: string,
) {
  const access = await assertCanAdminister(db, actor, slug)
  const normalized = email.trim().toLowerCase()
  const already = await db.membership.findFirst({
    where: { organizationId: access.id, user: { email: normalized } },
    select: { userId: true },
  })
  if (already) throw new ValidationError(`${normalized} is already a member.`)

  await db.invitation.deleteMany({
    where: { organizationId: access.id, email: normalized, acceptedAt: null },
  })
  const token = newToken()
  await db.invitation.create({
    data: {
      organizationId: access.id,
      email: normalized,
      role: 'MEMBER',
      tokenHash: hashToken(token),
      invitedById: actor.id,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    },
  })
  return { token, email: normalized }
}

export async function revokeInvite(db: Db, actor: Actor, inviteId: string) {
  const invite = await db.invitation.findUnique({
    where: { id: inviteId },
    select: { organization: { select: { slug: true } } },
  })
  if (!invite) throw new AuthError('Invite not found.', 'FORBIDDEN')
  await assertCanAdminister(db, actor, invite.organization.slug)
  await db.invitation.delete({ where: { id: inviteId } })
}

/**
 * Remove a member. Owners and admins can remove anyone; members can remove
 * themselves (leave). An org always keeps at least one owner.
 */
export async function removeMember(
  db: Db,
  actor: Actor,
  slug: string,
  userId: string,
) {
  const access =
    userId === actor.id
      ? await assertCanManage(db, actor, slug)
      : await assertCanAdminister(db, actor, slug)
  const target = await db.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId: access.id } },
    select: { role: true },
  })
  if (!target) throw new ValidationError('That person is not a member.')
  if (target.role === 'OWNER') {
    const owners = await db.membership.count({
      where: { organizationId: access.id, role: 'OWNER' },
    })
    if (owners <= 1) {
      throw new ValidationError('An organization needs at least one owner.')
    }
  }
  await db.membership.delete({
    where: { userId_organizationId: { userId, organizationId: access.id } },
  })
}

export type InviteState =
  | { status: 'invalid' }
  | {
      status: 'expired' | 'accepted' | 'valid'
      orgName: string
      orgSlug: string
      email: string
    }

/** What an invite link points to. Safe to show to anyone holding the link. */
export async function lookupInvite(
  db: Db,
  token: string,
): Promise<InviteState> {
  const invite = await db.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      email: true,
      expiresAt: true,
      acceptedAt: true,
      organization: { select: { name: true, slug: true } },
    },
  })
  if (!invite) return { status: 'invalid' }
  const base = {
    orgName: invite.organization.name,
    orgSlug: invite.organization.slug,
    email: invite.email,
  }
  if (invite.acceptedAt) return { status: 'accepted', ...base }
  if (invite.expiresAt <= new Date()) return { status: 'expired', ...base }
  return { status: 'valid', ...base }
}

/**
 * Accept an invite as the signed-in user. The user's email must match the
 * invited email, so a forwarded or leaked link cannot be used by someone else.
 */
export async function acceptInvite(
  db: Db,
  user: Pick<SessionUser, 'id' | 'email'>,
  token: string,
) {
  const invite = await db.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      acceptedAt: true,
      organizationId: true,
      organization: { select: { slug: true } },
    },
  })
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date()) {
    throw new ValidationError('This invite link is no longer valid.')
  }
  if (invite.email !== user.email.toLowerCase()) {
    throw new ValidationError(
      `This invite is for ${invite.email}. Sign in with that email to accept it.`,
    )
  }
  await db.membership.upsert({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: invite.organizationId,
      },
    },
    update: {},
    create: {
      userId: user.id,
      organizationId: invite.organizationId,
      role: invite.role,
    },
  })
  await db.invitation.update({
    where: { id: invite.id },
    data: { acceptedAt: new Date() },
  })
  return { slug: invite.organization.slug }
}
