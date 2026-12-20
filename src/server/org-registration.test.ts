// Integration test against local Supabase, inside a rolled-back transaction.
import { PrismaPg } from '@prisma/adapter-pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '#/generated/prisma/client'
import { getDatabaseUrl } from '#/database-url'
import { organizationInputSchema } from '#/lib/org-schema'
import { searchOrganizations } from './search'
import {
  StatusChangeError,
  changeOrganizationStatus,
  createOrganization,
} from './org-registration'
import type { Prisma } from '#/generated/prisma/client'

let url: string | undefined
try {
  url = getDatabaseUrl()
} catch {
  url = undefined
}
const isLocal = !!url && /@(127\.0\.0\.1|localhost):/.test(url)
class Rollback extends Error {}

const input = (
  over: Partial<Parameters<typeof organizationInputSchema.parse>[0]> = {},
) =>
  organizationInputSchema.parse({
    name: 'ZZ Test Pantry',
    ein: '987654321',
    mission: 'Test pantry used by integration tests.',
    website: '',
    email: 'pantry@example.com',
    phone: '555-555-0100',
    address: '1 Test St',
    city: 'Here',
    state: 'MN',
    zip: '00011',
    byAppointment: false,
    mailIn: false,
    pickup: false,
    causeSlugs: [],
    hours: [{ dayOfWeek: 3, opensAt: '10:00', closesAt: '12:00' }],
    ...over,
  })

describe.skipIf(!isLocal)('org registration and review (local DB)', () => {
  let prisma: PrismaClient
  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url! }),
    })
  })
  afterAll(() => prisma.$disconnect())

  async function inTx(
    fn: (
      tx: Prisma.TransactionClient,
      ids: { user: string; admin: string },
    ) => Promise<void>,
  ) {
    await prisma
      .$transaction(
        async (tx) => {
          await tx.$executeRaw`insert into zip_codes (zip, city, state, location)
          values ('00011', 'Here', 'MN', ST_SetSRID(ST_MakePoint(-93.1, 44.95), 4326)::geography)
          on conflict (zip) do nothing`
          const user = await tx.profile.create({
            data: {
              id: crypto.randomUUID(),
              email: `zz-${crypto.randomUUID()}@example.com`,
            },
          })
          const admin = await tx.profile.create({
            data: {
              id: crypto.randomUUID(),
              email: `zz-${crypto.randomUUID()}@example.com`,
              role: 'ADMIN',
            },
          })
          await fn(tx, { user: user.id, admin: admin.id })
          throw new Rollback()
        },
        { timeout: 15_000 },
      )
      .catch((e) => {
        if (!(e instanceof Rollback)) throw e
      })
  }

  it('registers a pending org owned by the user, placed at its zip', async () => {
    await inTx(async (tx, ids) => {
      const org = await createOrganization(tx, ids.user, input())
      expect(org.slug).toBe('zz-test-pantry')
      expect(org.located).toBe(true)
      const saved = await tx.organization.findUniqueOrThrow({
        where: { id: org.id },
        include: { memberships: true, hours: true },
      })
      expect(saved.status).toBe('PENDING')
      expect(saved.ein).toBe('98-7654321')
      expect(saved.memberships).toEqual([
        expect.objectContaining({ userId: ids.user, role: 'OWNER' }),
      ])
      expect(saved.hours).toHaveLength(1)
    })
  })

  it('gives a second org with the same name a new slug', async () => {
    await inTx(async (tx, ids) => {
      await createOrganization(tx, ids.user, input())
      const second = await createOrganization(tx, ids.user, input())
      expect(second.slug).toBe('zz-test-pantry-2')
    })
  })

  it('flags an org whose zip is not in the table', async () => {
    await inTx(async (tx, ids) => {
      const org = await createOrganization(
        tx,
        ids.user,
        input({ zip: '00099' }),
      )
      expect(org.located).toBe(false)
    })
  })

  it('shows in search only after approval, and not after suspension', async () => {
    await inTx(async (tx, ids) => {
      const org = await createOrganization(tx, ids.user, input())
      const found = async () => {
        const r = await searchOrganizations(tx, { zip: '00011', mi: 1 })
        return r.status === 'ok' && r.nearby.some((o) => o.id === org.id)
      }
      expect(await found()).toBe(false)

      await changeOrganizationStatus(tx, {
        organizationId: org.id,
        action: 'approve',
        adminId: ids.admin,
      })
      const approved = await tx.organization.findUniqueOrThrow({
        where: { id: org.id },
      })
      expect(approved.status).toBe('APPROVED')
      expect(approved.approvedById).toBe(ids.admin)
      expect(approved.approvedAt).not.toBeNull()
      expect(await found()).toBe(true)

      await changeOrganizationStatus(tx, {
        organizationId: org.id,
        action: 'suspend',
        adminId: ids.admin,
        reason: 'Listing spam',
      })
      const suspended = await tx.organization.findUniqueOrThrow({
        where: { id: org.id },
      })
      expect(suspended.status).toBe('SUSPENDED')
      expect(suspended.statusReason).toBe('Listing spam')
      expect(await found()).toBe(false)
    })
  })

  it('refuses a transition that is not allowed', async () => {
    await inTx(async (tx, ids) => {
      const org = await createOrganization(tx, ids.user, input())
      await expect(
        changeOrganizationStatus(tx, {
          organizationId: org.id,
          action: 'suspend',
          adminId: ids.admin,
        }),
      ).rejects.toBeInstanceOf(StatusChangeError)
    })
  })
})
