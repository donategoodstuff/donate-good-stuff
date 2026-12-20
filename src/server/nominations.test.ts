import { PrismaPg } from '@prisma/adapter-pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '#/generated/prisma/client'
import { getDatabaseUrl } from '#/database-url'
import { nominationInputSchema } from '#/lib/nomination-schema'
import { createNomination, updateNomination } from './nominations'
import { ValidationError } from './org-management'

describe('nominationInputSchema', () => {
  const base = { orgName: 'Some Pantry', nominatorEmail: 'Me@Example.com' }
  it('needs only a name and an email', () => {
    expect(nominationInputSchema.parse(base)).toMatchObject({
      orgName: 'Some Pantry',
      nominatorEmail: 'me@example.com',
      website: '',
      zip: '',
    })
  })
  it('rejects a filled honeypot', () => {
    expect(
      nominationInputSchema.safeParse({ ...base, company: 'spam inc' }).success,
    ).toBe(false)
  })
  it('rejects a bad zip', () => {
    expect(
      nominationInputSchema.safeParse({ ...base, zip: '123' }).success,
    ).toBe(false)
  })
})

let url: string | undefined
try {
  url = getDatabaseUrl()
} catch {
  url = undefined
}
const isLocal = !!url && /@(127\.0\.0\.1|localhost):/.test(url)
class Rollback extends Error {}

describe.skipIf(!isLocal)('nominations (local DB)', () => {
  let prisma: PrismaClient
  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url! }),
    })
  })
  afterAll(() => prisma.$disconnect())

  it('stamps contactedAt once and links a registered org by slug', async () => {
    await prisma
      .$transaction(async (tx) => {
        const n = await createNomination(
          tx,
          nominationInputSchema.parse({
            orgName: 'ZZ Pantry',
            nominatorEmail: 'zz@example.com',
          }),
        )
        const update = (
          status: 'NEW' | 'CONTACTED' | 'REGISTERED',
          organizationSlug = '',
        ) =>
          updateNomination(tx, {
            id: n.id,
            status,
            adminNotes: 'called',
            organizationSlug,
          })

        await update('CONTACTED')
        const first = await tx.nomination.findUniqueOrThrow({
          where: { id: n.id },
        })
        expect(first.contactedAt).not.toBeNull()
        expect(first.adminNotes).toBe('called')

        await expect(
          update('REGISTERED', 'zz-no-such-org'),
        ).rejects.toBeInstanceOf(ValidationError)

        const org = await tx.organization.findFirstOrThrow({
          select: { id: true, slug: true },
        })
        await update('REGISTERED', org.slug)
        const linked = await tx.nomination.findUniqueOrThrow({
          where: { id: n.id },
        })
        expect(linked.organizationId).toBe(org.id)
        expect(linked.contactedAt?.getTime()).toBe(first.contactedAt?.getTime())

        await update('NEW')
        expect(
          (await tx.nomination.findUniqueOrThrow({ where: { id: n.id } }))
            .contactedAt,
        ).toBeNull()
        throw new Rollback()
      })
      .catch((e) => {
        if (!(e instanceof Rollback)) throw e
      })
  })
})
