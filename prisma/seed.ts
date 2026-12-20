// Dev/staging seed. All organizations and people here are invented.
// Real nonprofit data comes from the Caspio import (data/import/, never committed).
// Safe to re-run: example orgs are replaced by slug, reference data is upserted.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.js'
import { getDatabaseUrl } from '../src/database-url.js'
import { CATEGORIES, CAUSE_AREAS, slugify } from './taxonomy.js'
import { NOMINATIONS, ORGS, ZIPS } from './seed-data.js'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: getDatabaseUrl() }),
})

const DAY = 24 * 60 * 60 * 1000
const timeOfDay = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`)

async function main() {
  console.log('Seeding reference data…')
  for (const [i, name] of CATEGORIES.entries()) {
    await prisma.category.upsert({
      where: { slug: slugify(name) },
      update: { name, sortOrder: i },
      create: { slug: slugify(name), name, sortOrder: i },
    })
  }
  for (const [i, name] of CAUSE_AREAS.entries()) {
    await prisma.causeArea.upsert({
      where: { slug: slugify(name) },
      update: { name, sortOrder: i },
      create: { slug: slugify(name), name, sortOrder: i },
    })
  }
  for (const [zip, city, lat, lng] of ZIPS) {
    await prisma.$executeRaw`
      insert into zip_codes (zip, city, state, location)
      values (${zip}, ${city}, 'MN', ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography)
      on conflict (zip) do update set city = excluded.city, location = excluded.location`
  }

  console.log(`Seeding ${ORGS.length} example organizations…`)
  // Remove example orgs from earlier seed runs, including renamed ones.
  await prisma.organization.deleteMany({
    where: { slug: { startsWith: 'example-' } },
  })
  for (const o of ORGS) {
    const slug = slugify(o.name)
    const city = ZIPS.find((z) => z[0] === o.zip)?.[1] ?? 'Saint Paul'
    const org = await prisma.organization.create({
      data: {
        slug,
        name: o.name,
        ein: '00-0000000',
        mission: o.mission,
        website: `https://${slug}.example`,
        email: `contact@${slug}.example`,
        phone: '555-555-0100',
        address: o.address,
        city,
        state: 'MN',
        zip: o.zip,
        status: o.status,
        approvedAt: o.status === 'APPROVED' ? new Date() : null,
        mailIn: o.mailIn ?? false,
        pickup: o.pickup ?? false,
        byAppointment: o.byAppointment ?? false,
        causes: {
          create: o.causes.map((c) => ({
            causeArea: { connect: { slug: slugify(c) } },
          })),
        },
        hours: {
          create: (o.hours ?? []).map(([dayOfWeek, opens, closes]) => ({
            dayOfWeek,
            opensAt: timeOfDay(opens),
            closesAt: timeOfDay(closes),
          })),
        },
        listings: {
          create: o.listings.map((l) => ({
            title: l.title,
            description: l.description,
            quantity: l.quantity ?? null,
            expiresAt:
              l.expiresInDays === undefined
                ? null
                : new Date(Date.now() + l.expiresInDays * DAY),
            categories: {
              create: l.categories.map((c) => ({
                category: { connect: { slug: slugify(c) } },
              })),
            },
          })),
        },
      },
    })
    // Place the org at its zip centroid.
    await prisma.$executeRaw`
      update organizations o set location = z.location
      from zip_codes z where z.zip = o.zip and o.id = ${org.id}::uuid`
  }

  console.log('Seeding example nominations…')
  await prisma.nomination.deleteMany({
    where: { orgName: { startsWith: 'Example ' } },
  })
  await prisma.nomination.createMany({ data: NOMINATIONS })
  console.log('Done.')
}

main()
  .catch((e) => {
    console.error('Seed failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
