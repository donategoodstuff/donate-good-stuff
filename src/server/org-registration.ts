import { nextStatus, slugifyName } from '#/lib/org-schema'
import type { Prisma, PrismaClient } from '#/generated/prisma/client'
import type { OrganizationData, StatusAction } from '#/lib/org-schema'

type Db = PrismaClient | Prisma.TransactionClient

const timeOfDay = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`)

/** First free slug: "name", then "name-2", "name-3", … */
async function uniqueSlug(db: Db, name: string) {
  const base = slugifyName(name)
  const taken = new Set(
    (
      await db.organization.findMany({
        where: { slug: { startsWith: base } },
        select: { slug: true },
      })
    ).map((o) => o.slug),
  )
  if (!taken.has(base)) return base
  for (let i = 2; ; i++) {
    const candidate = `${base}-${i}`
    if (!taken.has(candidate)) return candidate
  }
}

/** Point the org at its zip centroid. Returns false when the zip is not in the table. */
export async function setLocationFromZip(db: Db, organizationId: string) {
  const updated = await db.$executeRaw`
    update organizations o set location = z.location
    from zip_codes z where z.zip = o.zip and o.id = ${organizationId}::uuid`
  if (updated === 0) {
    await db.$executeRaw`update organizations set location = null where id = ${organizationId}::uuid`
  }
  return updated > 0
}

/**
 * Register a new organization for `userId`. It starts PENDING (hidden from
 * search) and the user becomes its OWNER.
 */
export function registerOrganization(
  db: PrismaClient,
  userId: string,
  data: OrganizationData,
) {
  return db.$transaction((tx) => createOrganization(tx, userId, data))
}

/** The body of registerOrganization, for callers that already hold a transaction. */
export async function createOrganization(
  tx: Prisma.TransactionClient,
  userId: string,
  data: OrganizationData,
) {
  const causes = await tx.causeArea.findMany({
    where: { slug: { in: data.causeSlugs } },
    select: { id: true },
  })
  const org = await tx.organization.create({
    data: {
      slug: await uniqueSlug(tx, data.name),
      name: data.name,
      ein: data.ein,
      mission: data.mission,
      website: data.website || null,
      email: data.email,
      phone: data.phone,
      address: data.address,
      city: data.city,
      state: data.state,
      zip: data.zip,
      byAppointment: data.byAppointment,
      mailIn: data.mailIn,
      pickup: data.pickup,
      status: 'PENDING',
      memberships: { create: { userId, role: 'OWNER' } },
      causes: { create: causes.map((c) => ({ causeAreaId: c.id })) },
      hours: {
        create: data.hours.map((h) => ({
          dayOfWeek: h.dayOfWeek,
          opensAt: timeOfDay(h.opensAt),
          closesAt: timeOfDay(h.closesAt),
        })),
      },
    },
    select: { id: true, slug: true, name: true },
  })
  const located = await setLocationFromZip(tx, org.id)
  return { ...org, located }
}

export class StatusChangeError extends Error {}

/**
 * Admin status change (approve, reject, suspend, reinstate).
 * Throws StatusChangeError when the action is not allowed from the current status.
 */
export async function changeOrganizationStatus(
  db: Db,
  input: {
    organizationId: string
    action: StatusAction
    adminId: string
    reason?: string | null
  },
) {
  const org = await db.organization.findUnique({
    where: { id: input.organizationId },
    select: { status: true },
  })
  if (!org) throw new StatusChangeError('Organization not found.')
  const to = nextStatus(org.status, input.action)
  if (!to) {
    throw new StatusChangeError(
      `Cannot ${input.action} an organization that is ${org.status.toLowerCase()}.`,
    )
  }
  const approving = to === 'APPROVED'
  return db.organization.update({
    where: { id: input.organizationId },
    data: {
      status: to,
      statusReason: approving ? null : input.reason?.trim() || null,
      ...(approving
        ? { approvedAt: new Date(), approvedById: input.adminId }
        : {}),
    },
    select: { id: true, status: true },
  })
}
