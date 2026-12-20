import { ValidationError } from './org-management'
import type { Prisma, PrismaClient } from '#/generated/prisma/client'
import type { NominationData, NominationStatus } from '#/lib/nomination-schema'

type Db = PrismaClient | Prisma.TransactionClient

export async function createNomination(db: Db, data: NominationData) {
  const nullable = (v: string) => v || null
  return db.nomination.create({
    data: {
      orgName: data.orgName,
      website: nullable(data.website),
      address: nullable(data.address),
      city: nullable(data.city),
      state: nullable(data.state),
      zip: nullable(data.zip),
      nominatorFirstName: nullable(data.nominatorFirstName),
      nominatorLastName: nullable(data.nominatorLastName),
      nominatorEmail: data.nominatorEmail,
      nominatorPhone: nullable(data.nominatorPhone),
    },
    select: { id: true },
  })
}

export async function listNominations(db: Db, status: NominationStatus) {
  const [counts, rows] = await Promise.all([
    db.nomination.groupBy({ by: ['status'], _count: { _all: true } }),
    db.nomination.findMany({
      where: { status },
      orderBy: { createdAt: status === 'NEW' ? 'asc' : 'desc' },
      take: 200,
      include: { organization: { select: { slug: true, name: true } } },
    }),
  ])
  return {
    counts: Object.fromEntries(
      counts.map((c) => [c.status, c._count._all]),
    ) as Partial<Record<NominationStatus, number>>,
    nominations: rows.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
      contactedAt: n.contactedAt?.toISOString() ?? null,
    })),
  }
}

/**
 * Admin update. CONTACTED stamps contactedAt the first time. REGISTERED may
 * link the org the nomination turned into (by slug).
 */
export async function updateNomination(
  db: Db,
  input: {
    id: string
    status: NominationStatus
    adminNotes: string
    organizationSlug: string
  },
) {
  const current = await db.nomination.findUnique({
    where: { id: input.id },
    select: { contactedAt: true },
  })
  if (!current) throw new ValidationError('Nomination not found.')

  let organizationId: string | null = null
  if (input.organizationSlug) {
    const org = await db.organization.findUnique({
      where: { slug: input.organizationSlug },
      select: { id: true },
    })
    if (!org)
      throw new ValidationError(
        `No organization with slug "${input.organizationSlug}".`,
      )
    organizationId = org.id
  }

  const contacted = input.status !== 'NEW'
  return db.nomination.update({
    where: { id: input.id },
    data: {
      status: input.status,
      adminNotes: input.adminNotes || null,
      organizationId,
      contactedAt: contacted ? (current.contactedAt ?? new Date()) : null,
    },
    select: { id: true, status: true },
  })
}
