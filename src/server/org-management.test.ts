// Integration test against local Supabase, inside a rolled-back transaction.
import { PrismaPg } from '@prisma/adapter-pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '#/generated/prisma/client'
import { getDatabaseUrl } from '#/database-url'
import { listingInputSchema } from '#/lib/listing-schema'
import { organizationInputSchema } from '#/lib/org-schema'
import { AuthError } from './middleware'
import {
  ValidationError,
  assertCanManage,
  createListing,
  deleteListing,
  endListing,
  getManagedOrganization,
  updateListing,
  updateOrganizationProfile,
} from './org-management'
import {
  changeOrganizationStatus,
  createOrganization,
} from './org-registration'
import { searchOrganizations } from './search'
import type { Prisma } from '#/generated/prisma/client'

let url: string | undefined
try {
  url = getDatabaseUrl()
} catch {
  url = undefined
}
const isLocal = !!url && /@(127\.0\.0\.1|localhost):/.test(url)
class Rollback extends Error {}

const profile = organizationInputSchema.parse({
  name: 'ZZ Managed Org',
  ein: '111111111',
  mission: 'Org used by management integration tests.',
  website: '',
  email: 'managed@example.com',
  phone: '555-555-0100',
  address: '1 Test St',
  city: 'Here',
  state: 'MN',
  zip: '00021',
  byAppointment: false,
  mailIn: false,
  pickup: false,
  causeSlugs: [],
  hours: [],
})

type Ctx = {
  tx: Prisma.TransactionClient
  owner: { id: string; role: 'USER' }
  stranger: { id: string; role: 'USER' }
  admin: { id: string; role: 'ADMIN' }
  slug: string
  orgId: string
}

describe.skipIf(!isLocal)('org management (local DB)', () => {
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
          await tx.$executeRaw`insert into zip_codes (zip, city, state, location) values
            ('00021', 'Here', 'MN', ST_SetSRID(ST_MakePoint(-93.1, 44.95), 4326)::geography)
            on conflict (zip) do nothing`
          await tx.category.upsert({
            where: { slug: 'zz-test-cat' },
            update: { active: true },
            create: { slug: 'zz-test-cat', name: 'ZZ Test Category' },
          })
          const mk = (role: 'USER' | 'ADMIN') =>
            tx.profile.create({
              data: {
                id: crypto.randomUUID(),
                email: `zz-${crypto.randomUUID()}@example.com`,
                role,
              },
            })
          const owner = await mk('USER')
          const stranger = await mk('USER')
          const admin = await mk('ADMIN')
          const org = await createOrganization(tx, owner.id, profile)
          await fn({
            tx,
            owner: { id: owner.id, role: 'USER' },
            stranger: { id: stranger.id, role: 'USER' },
            admin: { id: admin.id, role: 'ADMIN' },
            slug: org.slug,
            orgId: org.id,
          })
          throw new Rollback()
        },
        { timeout: 15_000 },
      )
      .catch((e) => {
        if (!(e instanceof Rollback)) throw e
      })
  }

  const listing = (over: Record<string, unknown> = {}) =>
    listingInputSchema.parse({
      title: 'Sleeping bags',
      categorySlugs: ['zz-test-cat'],
      ...over,
    })

  it('lets members and admins manage, and refuses everyone else', async () => {
    await inTx(async ({ tx, owner, stranger, admin, slug }) => {
      await expect(assertCanManage(tx, owner, slug)).resolves.toMatchObject({
        role: 'OWNER',
      })
      await expect(assertCanManage(tx, admin, slug)).resolves.toMatchObject({
        role: 'ADMIN',
      })
      await expect(assertCanManage(tx, stranger, slug)).rejects.toBeInstanceOf(
        AuthError,
      )
      // Unknown slugs look the same as forbidden ones.
      await expect(
        assertCanManage(tx, stranger, 'zz-no-such-org'),
      ).rejects.toBeInstanceOf(AuthError)
    })
  })

  it('refuses listing changes from a non-member', async () => {
    await inTx(async ({ tx, owner, stranger, slug }) => {
      await expect(
        createListing(tx, stranger, slug, listing()),
      ).rejects.toBeInstanceOf(AuthError)
      const l = await createListing(tx, owner, slug, listing())
      await expect(
        updateListing(tx, stranger, l.id, listing()),
      ).rejects.toBeInstanceOf(AuthError)
      await expect(endListing(tx, stranger, l.id)).rejects.toBeInstanceOf(
        AuthError,
      )
      await expect(deleteListing(tx, stranger, l.id)).rejects.toBeInstanceOf(
        AuthError,
      )
    })
  })

  it('runs the listing lifecycle and search follows it', async () => {
    await inTx(async ({ tx, owner, admin, slug, orgId }) => {
      await changeOrganizationStatus(tx, {
        organizationId: orgId,
        action: 'approve',
        adminId: admin.id,
      })
      const found = async (q: string) => {
        const r = await searchOrganizations(tx, { zip: '00021', mi: 1, q })
        return r.status === 'ok' && r.nearby.some((o) => o.id === orgId)
      }

      const l = await createListing(tx, owner, slug, listing())
      expect(await found('sleeping bag')).toBe(true)

      await updateListing(
        tx,
        owner,
        l.id,
        listing({ title: 'Tents', expiresOn: '2099-12-31' }),
      )
      expect(await found('sleeping bag')).toBe(false)
      expect(await found('tent')).toBe(true)

      await endListing(tx, owner, l.id)
      expect(await found('tent')).toBe(false)
      const managed = await getManagedOrganization(tx, owner, slug)
      expect(managed.listings).toHaveLength(1) // ended listings stay visible to the org

      await deleteListing(tx, owner, l.id)
      expect(
        (await getManagedOrganization(tx, owner, slug)).listings,
      ).toHaveLength(0)
    })
  })

  it('rejects a past end date and unknown categories', async () => {
    await inTx(async ({ tx, owner, slug }) => {
      await expect(
        createListing(tx, owner, slug, listing({ expiresOn: '2000-01-01' })),
      ).rejects.toBeInstanceOf(ValidationError)
      await expect(
        createListing(tx, owner, slug, listing({ categorySlugs: ['zz-nope'] })),
      ).rejects.toBeInstanceOf(ValidationError)
    })
  })

  it('updates the profile, keeps the slug, and moves the location with the zip', async () => {
    await inTx(async ({ tx, owner, slug, orgId }) => {
      const r = await updateOrganizationProfile(tx, owner, slug, {
        ...profile,
        name: 'ZZ Renamed Org',
        zip: '00099',
        hours: [{ dayOfWeek: 6, opensAt: '10:00', closesAt: '12:00' }],
      })
      expect(r).toEqual({ slug, located: false })
      const saved = await getManagedOrganization(tx, owner, slug)
      expect(saved.name).toBe('ZZ Renamed Org')
      expect(saved.slug).toBe(slug)
      expect(saved.hours).toEqual([
        { dayOfWeek: 6, opensAt: '10:00', closesAt: '12:00' },
      ])
      const loc = await tx.$queryRaw<Array<{ has: boolean }>>`
        select location is not null as has from organizations where id = ${orgId}::uuid`
      expect(loc[0].has).toBe(false)
    })
  })
})
