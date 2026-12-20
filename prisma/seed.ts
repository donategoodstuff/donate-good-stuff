// Dev/staging seed. All organizations and people here are invented.
// Real nonprofit data comes from the Caspio import (data/import/, never committed).
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.js'
import { getDatabaseUrl } from '../src/database-url.js'
import { CATEGORIES, CAUSE_AREAS, slugify } from './taxonomy.js'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: getDatabaseUrl() }),
})

// A few Twin Cities zip centroids (approximate) so distance search works in dev.
// The full US table is loaded from the Census ZCTA gazetteer by a separate script.
const ZIPS: Array<[zip: string, city: string, lat: number, lng: number]> = [
  ['55101', 'Saint Paul', 44.9512, -93.0901],
  ['55104', 'Saint Paul', 44.9535, -93.1585],
  ['55105', 'Saint Paul', 44.9346, -93.1652],
  ['55401', 'Minneapolis', 44.9847, -93.2702],
  ['55404', 'Minneapolis', 44.9637, -93.2617],
  ['55408', 'Minneapolis', 44.9468, -93.2862],
  ['55113', 'Roseville', 45.013, -93.1565],
  ['55125', 'Woodbury', 44.9195, -92.944],
]

type SeedOrg = {
  name: string
  zip: string
  status: 'PENDING' | 'APPROVED'
  mailIn?: boolean
  pickup?: boolean
  byAppointment?: boolean
  causes: Array<string>
  listings: Array<{
    title: string
    description: string
    categories: Array<string>
  }>
}

const ORGS: Array<SeedOrg> = [
  {
    name: 'Example Family Shelter',
    zip: '55104',
    status: 'APPROVED',
    causes: ['Homelessness', 'Children and Youth'],
    listings: [
      {
        title: 'Winter coats',
        description: 'Kids sizes infant to 14/16. Clean, no rips.',
        categories: ['Clothing', 'Infants and Children'],
      },
      {
        title: 'Twin sheets',
        description: 'New or gently used.',
        categories: ['Household'],
      },
    ],
  },
  {
    name: 'Example Animal Rescue',
    zip: '55408',
    status: 'APPROVED',
    pickup: true,
    causes: ['Animals'],
    listings: [
      {
        title: 'Pet carriers and crates',
        description: 'Any size, working latches.',
        categories: ['Animals'],
      },
    ],
  },
  {
    name: 'Example Music Library',
    zip: '55125',
    status: 'APPROVED',
    mailIn: true,
    byAppointment: true,
    causes: ['Arts and Culture', 'Education'],
    listings: [
      {
        title: 'Band instruments',
        description: 'Flutes, clarinets, trumpets. Repairs OK.',
        categories: ['Musical Instruments', 'Education'],
      },
    ],
  },
  {
    name: 'Example Food Shelf (pending)',
    zip: '55101',
    status: 'PENDING',
    causes: ['Poverty'],
    listings: [],
  },
]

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

  console.log('Seeding example organizations…')
  for (const o of ORGS) {
    const slug = slugify(o.name)
    await prisma.organization.deleteMany({ where: { slug } })
    const org = await prisma.organization.create({
      data: {
        slug,
        name: o.name,
        ein: '00-0000000',
        mission: `${o.name} is invented seed data for development.`,
        email: `contact@${slug}.example`,
        phone: '555-555-0100',
        address: '123 Example St',
        city: ZIPS.find((z) => z[0] === o.zip)?.[1] ?? 'Saint Paul',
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
          create: [1, 2, 3, 4, 5].map((d) => ({
            dayOfWeek: d,
            opensAt: new Date('1970-01-01T09:00:00Z'),
            closesAt: new Date('1970-01-01T17:00:00Z'),
          })),
        },
        listings: {
          create: o.listings.map((l) => ({
            title: l.title,
            description: l.description,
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
  console.log('Done.')
}

main()
  .catch((e) => {
    console.error('Seed failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
