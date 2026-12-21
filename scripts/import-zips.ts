// Loads every US ZIP centroid (Census ZCTA Gazetteer) into zip_codes.
// Usage: pnpm db:zips            (uses DATABASE_URL, like db:seed)
//
// Downloads the Census file once into data/zcta/ (gitignored), checks its
// SHA-256, then upserts in batches. Safe to re-run. Only the location is
// updated on existing rows, so seeded city/state values stay.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js'
import { getDatabaseUrl } from '../src/database-url.js'
import {
  ZCTA_SHA256,
  ZCTA_URL,
  ZCTA_YEAR,
  parseGazetteer,
} from '../prisma/zcta.js'

const CACHE_DIR = 'data/zcta'
const ZIP_PATH = join(CACHE_DIR, `${ZCTA_YEAR}_Gaz_zcta_national.zip`)
const BATCH = 1000

async function download() {
  if (existsSync(ZIP_PATH)) return
  mkdirSync(CACHE_DIR, { recursive: true })
  console.log(`Downloading ${ZCTA_URL}`)
  const res = await fetch(ZCTA_URL)
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`)
  writeFileSync(ZIP_PATH, Buffer.from(await res.arrayBuffer()))
}

function readText() {
  const sha = createHash('sha256').update(readFileSync(ZIP_PATH)).digest('hex')
  if (sha !== ZCTA_SHA256) {
    throw new Error(
      `${ZIP_PATH} has SHA-256 ${sha}, expected ${ZCTA_SHA256}. Delete it and re-run, or update ZCTA_SHA256 in prisma/zcta.ts after checking the new file.`,
    )
  }
  // The archive holds one text file. `unzip -p` prints it without extracting.
  return execFileSync('unzip', ['-p', ZIP_PATH], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
}

async function main() {
  await download()
  const zips = parseGazetteer(readText())
  console.log(`Parsed ${zips.length} ZIP codes`)

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: getDatabaseUrl() }),
  })
  try {
    for (let i = 0; i < zips.length; i += BATCH) {
      const rows = zips
        .slice(i, i + BATCH)
        .map(
          (z) =>
            Prisma.sql`(${z.zip}, ST_SetSRID(ST_MakePoint(${z.lng}, ${z.lat}), 4326)::geography)`,
        )
      await prisma.$executeRaw`
        insert into zip_codes (zip, location)
        values ${Prisma.join(rows)}
        on conflict (zip) do update set location = excluded.location`
    }
    const [{ count }] = await prisma.$queryRaw<[{ count: bigint }]>`
      select count(*) from zip_codes`
    console.log(`zip_codes now has ${count} rows`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
