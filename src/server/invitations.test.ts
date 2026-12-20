// Integration test against local Supabase, inside a rolled-back transaction.
import { PrismaPg } from '@prisma/adapter-pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '#/generated/prisma/client'
import { getDatabaseUrl } from '#/database-url'
import { organizationInputSchema } from '#/lib/org-schema'
import {
  acceptInvite,
  createInvite,
  hashToken,
  listMembers,
  lookupInvite,
  removeMember,
  revokeInvite,
} from './invitations'
import { AuthError } from './middleware'
import { ValidationError, assertCanManage } from './org-management'
import { createOrganization } from './org-registration'
import type { Prisma } from '#/generated/prisma/client'

let url: string | undefined
try {
  url = getDatabaseUrl()
} catch {
  url = undefined
}
const isLocal = !!url && /@(127\.0\.0\.1|localhost):/.test(url)
class Rollback extends Error {}

type U = { id: string; email: string; role: 'USER' | 'ADMIN' }
type Ctx = {
  tx: Prisma.TransactionClient
  owner: U
  invitee: U
  other: U
  slug: string
}

describe.skipIf(!isLocal)('invitations (local DB)', () => {
  let prisma: PrismaClient
  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url! }),
    })
  })
  afterAll(() => prisma.$disconnect())

  async function inTx(fn: (c: Ctx) => Promise<void>) {
    await prisma
      .$transaction(
        async (tx) => {
          const mk = async (): Promise<U> => {
            const p = await tx.profile.create({
              data: {
                id: crypto.randomUUID(),
                email: `zz-${crypto.randomUUID()}@example.com`,
              },
            })
            return { id: p.id, email: p.email, role: 'USER' }
          }
          const owner = await mk()
          const invitee = await mk()
          const other = await mk()
          const org = await createOrganization(
            tx,
            owner.id,
            organizationInputSchema.parse({
              name: 'ZZ Invite Org',
              ein: '222222222',
              mission: 'Org used by invitation integration tests.',
              website: '',
              email: 'invite@example.com',
              phone: '555-555-0100',
              address: '1 Test St',
              city: 'Here',
              state: 'MN',
              zip: '00031',
              byAppointment: false,
              mailIn: false,
              pickup: false,
              causeSlugs: [],
              hours: [],
            }),
          )
          await fn({ tx, owner, invitee, other, slug: org.slug })
          throw new Rollback()
        },
        { timeout: 15_000 },
      )
      .catch((e) => {
        if (!(e instanceof Rollback)) throw e
      })
  }

  it('stores only a hash of the token', async () => {
    await inTx(async ({ tx, owner, invitee, slug }) => {
      const { token } = await createInvite(
        tx,
        owner,
        slug,
        invitee.email.toUpperCase(),
      )
      const rows = await tx.invitation.findMany({
        where: { email: invitee.email },
      })
      expect(rows).toHaveLength(1)
      expect(rows[0].tokenHash).toBe(hashToken(token))
      expect(rows[0].tokenHash).not.toContain(token)
    })
  })

  it('lets the invited email join as a member, once', async () => {
    await inTx(async ({ tx, owner, invitee, slug }) => {
      const { token } = await createInvite(tx, owner, slug, invitee.email)
      expect(await lookupInvite(tx, token)).toMatchObject({
        status: 'valid',
        email: invitee.email,
      })

      await acceptInvite(tx, invitee, token)
      await expect(assertCanManage(tx, invitee, slug)).resolves.toMatchObject({
        role: 'MEMBER',
      })
      expect((await lookupInvite(tx, token)).status).toBe('accepted')
      await expect(acceptInvite(tx, invitee, token)).rejects.toBeInstanceOf(
        ValidationError,
      )
    })
  })

  it('refuses a different signed-in email', async () => {
    await inTx(async ({ tx, owner, invitee, other, slug }) => {
      const { token } = await createInvite(tx, owner, slug, invitee.email)
      await expect(acceptInvite(tx, other, token)).rejects.toThrow(
        /This invite is for/,
      )
      await expect(assertCanManage(tx, other, slug)).rejects.toBeInstanceOf(
        AuthError,
      )
    })
  })

  it('refuses expired, revoked, and unknown tokens', async () => {
    await inTx(async ({ tx, owner, invitee, slug }) => {
      const a = await createInvite(tx, owner, slug, invitee.email)
      await tx.invitation.updateMany({
        where: { tokenHash: hashToken(a.token) },
        data: { expiresAt: new Date(Date.now() - 1000) },
      })
      expect((await lookupInvite(tx, a.token)).status).toBe('expired')
      await expect(acceptInvite(tx, invitee, a.token)).rejects.toBeInstanceOf(
        ValidationError,
      )

      const b = await createInvite(tx, owner, slug, invitee.email)
      const inv = await tx.invitation.findUniqueOrThrow({
        where: { tokenHash: hashToken(b.token) },
      })
      await revokeInvite(tx, owner, inv.id)
      expect((await lookupInvite(tx, b.token)).status).toBe('invalid')
      expect((await lookupInvite(tx, 'x'.repeat(43))).status).toBe('invalid')
    })
  })

  it('only owners invite and remove; members may leave; one owner must remain', async () => {
    await inTx(async ({ tx, owner, invitee, other, slug }) => {
      const { token } = await createInvite(tx, owner, slug, invitee.email)
      await acceptInvite(tx, invitee, token)

      // A plain member cannot invite or remove others.
      await expect(
        createInvite(tx, invitee, slug, other.email),
      ).rejects.toBeInstanceOf(AuthError)
      await expect(
        removeMember(tx, invitee, slug, owner.id),
      ).rejects.toBeInstanceOf(AuthError)
      expect((await listMembers(tx, invitee, slug)).canAdminister).toBe(false)

      // Already a member: no second invite.
      await expect(
        createInvite(tx, owner, slug, invitee.email),
      ).rejects.toBeInstanceOf(ValidationError)

      // The last owner cannot leave.
      await expect(removeMember(tx, owner, slug, owner.id)).rejects.toThrow(
        /at least one owner/,
      )

      // A member can leave.
      await removeMember(tx, invitee, slug, invitee.id)
      expect(
        (await listMembers(tx, owner, slug)).members.map((m) => m.id),
      ).toEqual([owner.id])
    })
  })
})
