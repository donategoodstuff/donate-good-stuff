// Integration test: runs searchOrganizations against a real Postgres + PostGIS
// (local Supabase). Each test builds its own fixtures inside a transaction and
// rolls back, so it neither needs nor changes seed data.
// Skipped when no local database is reachable.
import { PrismaPg } from '@prisma/adapter-pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '#/generated/prisma/client'
import { getDatabaseUrl } from '#/database-url'
import { searchOrganizations } from './search'
import type { Prisma } from '#/generated/prisma/client'
import type { SearchParams, SearchResponse } from '#/lib/search-params'

let url: string | undefined
try {
  url = getDatabaseUrl()
} catch {
  url = undefined
}
const isLocal = !!url && /@(127\.0\.0\.1|localhost):/.test(url)

class Rollback extends Error {}

describe.skipIf(!isLocal)('searchOrganizations (local DB)', () => {
  let prisma: PrismaClient

  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url! }),
    })
  })
  afterAll(() => prisma.$disconnect())

  /** Run `fn` with fixtures in a transaction that is always rolled back. */
  async function withFixtures(
    fn: (tx: Prisma.TransactionClient) => Promise<void>,
  ) {
    await prisma
      .$transaction(async (tx) => {
        await fixtures(tx)
        await fn(tx)
        throw new Rollback()
      })
      .catch((e) => {
        if (!(e instanceof Rollback)) throw e
      })
  }

  async function fixtures(tx: Prisma.TransactionClient) {
    // Two zips ~6 mi apart, and one ~70 mi away.
    await tx.$executeRaw`
      insert into zip_codes (zip, city, state, location) values
        ('00001', 'Here', 'MN', ST_SetSRID(ST_MakePoint(-93.10, 44.95), 4326)::geography),
        ('00002', 'Near', 'MN', ST_SetSRID(ST_MakePoint(-93.22, 44.95), 4326)::geography),
        ('00003', 'Far',  'MN', ST_SetSRID(ST_MakePoint(-92.50, 44.06), 4326)::geography)
      on conflict (zip) do update set location = excluded.location`
    const cat = await tx.category.upsert({
      where: { slug: 'test-clothing' },
      update: {},
      create: { slug: 'test-clothing', name: 'Test Clothing' },
    })
    const mk = async (
      name: string,
      zip: string,
      opts: {
        status?: 'APPROVED' | 'PENDING' | 'SUSPENDED'
        mailIn?: boolean
        pickup?: boolean
        listings?: Array<{ title: string; expired?: boolean; cat?: boolean }>
      } = {},
    ) => {
      const org = await tx.organization.create({
        data: {
          slug: `zz-test-${name.toLowerCase().replace(/\W+/g, '-')}`,
          name,
          ein: '00-0000000',
          mission: 'test',
          email: 't@example.com',
          phone: '0',
          address: '1 Test St',
          city: 'Test',
          state: 'MN',
          zip,
          status: opts.status ?? 'APPROVED',
          mailIn: opts.mailIn ?? false,
          pickup: opts.pickup ?? false,
          listings: {
            create: (opts.listings ?? []).map((l) => ({
              title: l.title,
              expiresAt: l.expired ? new Date(Date.now() - 86_400_000) : null,
              categories: l.cat
                ? { create: [{ categoryId: cat.id }] }
                : undefined,
            })),
          },
        },
      })
      await tx.$executeRaw`update organizations o set location = z.location
        from zip_codes z where z.zip = o.zip and o.id = ${org.id}::uuid`
    }
    await mk('ZZ Near Coats', '00002', {
      pickup: true,
      listings: [{ title: 'Winter coats', cat: true }],
    })
    await mk('ZZ Here Bikes', '00001', { listings: [{ title: 'Bicycles' }] })
    await mk('ZZ Expired Coats', '00001', {
      listings: [{ title: 'Winter coats', expired: true }],
    })
    await mk('ZZ Pending Coats', '00001', {
      status: 'PENDING',
      listings: [{ title: 'Winter coats' }],
    })
    await mk('ZZ Suspended Coats', '00001', {
      status: 'SUSPENDED',
      listings: [{ title: 'Winter coats' }],
    })
    await mk('ZZ Far Coats', '00003', { listings: [{ title: 'Winter coats' }] })
    await mk('ZZ Far Mail-in Coats', '00003', {
      mailIn: true,
      listings: [{ title: 'Coats by mail' }],
    })
  }

  const run = async (tx: Prisma.TransactionClient, p: SearchParams) => {
    const r = await searchOrganizations(tx, p)
    return r
  }
  const names = (r: SearchResponse, group: 'nearby' | 'mailIn') =>
    r.status === 'ok'
      ? r[group].map((o) => o.name).filter((n) => n.startsWith('ZZ '))
      : []

  it('is idle without a zip or coordinates', async () => {
    expect(await searchOrganizations(prisma, { q: 'coats' })).toEqual({
      status: 'idle',
    })
  })

  it('reports an unknown zip', async () => {
    expect(await searchOrganizations(prisma, { zip: '99999' })).toEqual({
      status: 'unknown-zip',
      zip: '99999',
    })
  })

  it('finds approved orgs with unexpired matching listings, nearest first, plus mail-in', async () => {
    await withFixtures(async (tx) => {
      const r = await run(tx, { zip: '00001', mi: 25, q: 'coat' })
      expect(r.status).toBe('ok')
      // Stemming: "coat" matches "coats". Expired, pending, suspended and far orgs are out.
      expect(names(r, 'nearby')).toEqual(['ZZ Near Coats'])
      // Mail-in orgs show at any distance, in their own group.
      expect(names(r, 'mailIn')).toEqual(['ZZ Far Mail-in Coats'])
      if (r.status === 'ok') {
        const near = r.nearby.find((o) => o.name === 'ZZ Near Coats')!
        expect(near.miles).toBeGreaterThan(5)
        expect(near.miles).toBeLessThan(7)
        expect(near.matchedListings).toEqual(['Winter coats'])
        // Map positions: the org sits at zip 00002, the search at zip 00001.
        expect(near.lat).toBeCloseTo(44.95, 5)
        expect(near.lng).toBeCloseTo(-93.22, 5)
        expect(r.origin.lat).toBeCloseTo(44.95, 5)
        expect(r.origin.lng).toBeCloseTo(-93.1, 5)
      }
    })
  })

  it('returns all approved orgs in range when there is no item or category', async () => {
    await withFixtures(async (tx) => {
      const r = await run(tx, { zip: '00001', mi: 25 })
      // Same distance: orgs with active listings rank ahead of orgs with none.
      expect(names(r, 'nearby')).toEqual([
        'ZZ Here Bikes',
        'ZZ Expired Coats',
        'ZZ Near Coats',
      ])
    })
  })

  it('respects the radius', async () => {
    await withFixtures(async (tx) => {
      const r = await run(tx, { zip: '00001', mi: 5, q: 'coats' })
      expect(names(r, 'nearby')).toEqual([])
      const wide = await run(tx, { zip: '00001', mi: 100, q: 'coats' })
      // A mail-in org inside the radius is listed with the nearby orgs.
      expect(names(wide, 'nearby')).toEqual([
        'ZZ Near Coats',
        'ZZ Far Coats',
        'ZZ Far Mail-in Coats',
      ])
      expect(names(wide, 'mailIn')).toEqual([])
    })
  })

  it('filters by category, org name, and pickup', async () => {
    await withFixtures(async (tx) => {
      expect(
        names(await run(tx, { zip: '00001', cat: 'test-clothing' }), 'nearby'),
      ).toEqual(['ZZ Near Coats'])
      expect(
        names(await run(tx, { zip: '00001', org: 'bikes' }), 'nearby'),
      ).toEqual(['ZZ Here Bikes'])
      expect(
        names(await run(tx, { zip: '00001', pickup: true }), 'nearby'),
      ).toEqual(['ZZ Near Coats'])
    })
  })

  it('searches from coordinates', async () => {
    await withFixtures(async (tx) => {
      const r = await run(tx, { lat: 44.95, lng: -93.22, mi: 2, q: 'coats' })
      expect(names(r, 'nearby')).toEqual(['ZZ Near Coats'])
      if (r.status === 'ok')
        expect(r.origin).toEqual({ lat: 44.95, lng: -93.22 })
    })
  })

  it('treats LIKE wildcards in the org name as text', async () => {
    await withFixtures(async (tx) => {
      expect(
        names(await run(tx, { zip: '00001', org: '%' }), 'nearby'),
      ).toEqual([])
    })
  })
})
