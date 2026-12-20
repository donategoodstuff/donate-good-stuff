import { endOfDay, todayInput } from '#/lib/dates'
import { AuthError } from './middleware'
import { setLocationFromZip } from './org-registration'
import type { Prisma, PrismaClient } from '#/generated/prisma/client'
import type { ListingData } from '#/lib/listing-schema'
import type { OrganizationData } from '#/lib/org-schema'
import type { SessionUser } from './auth'

type Db = PrismaClient | Prisma.TransactionClient
type Actor = Pick<SessionUser, 'id' | 'role'>

const hhmm = (d: Date) => d.toISOString().slice(11, 16)
const timeOfDay = (s: string) => new Date(`1970-01-01T${s}:00Z`)

export class ValidationError extends Error {}

/**
 * The org `slug` names, if `actor` may manage it: any member, or a platform
 * admin. Throws AuthError('FORBIDDEN') otherwise, and for unknown slugs
 * (so non-members cannot probe which orgs exist).
 */
export async function assertCanManage(db: Db, actor: Actor, slug: string) {
  const org = await db.organization.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      memberships: { where: { userId: actor.id }, select: { role: true } },
    },
  })
  const membership = org?.memberships[0]
  if (!org || (!membership && actor.role !== 'ADMIN')) {
    throw new AuthError('You do not manage this organization.', 'FORBIDDEN')
  }
  return {
    id: org.id,
    slug: org.slug,
    role: membership?.role ?? ('ADMIN' as const),
  }
}

/** Everything the manage pages need: profile fields and all listings, expired included. */
export async function getManagedOrganization(
  db: Db,
  actor: Actor,
  slug: string,
) {
  const access = await assertCanManage(db, actor, slug)
  const org = await db.organization.findUniqueOrThrow({
    where: { id: access.id },
    select: {
      id: true,
      slug: true,
      name: true,
      ein: true,
      mission: true,
      website: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      zip: true,
      status: true,
      statusReason: true,
      byAppointment: true,
      mailIn: true,
      pickup: true,
      hours: { orderBy: { dayOfWeek: 'asc' } },
      causes: { select: { causeArea: { select: { slug: true } } } },
      listings: {
        orderBy: [{ updatedAt: 'desc' }],
        select: {
          id: true,
          title: true,
          description: true,
          quantity: true,
          expiresAt: true,
          updatedAt: true,
          categories: {
            select: { category: { select: { slug: true, name: true } } },
          },
        },
      },
    },
  })
  return {
    ...org,
    role: access.role,
    hours: org.hours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      opensAt: hhmm(h.opensAt),
      closesAt: hhmm(h.closesAt),
    })),
    causeSlugs: org.causes.map((c) => c.causeArea.slug),
    listings: org.listings.map((l) => ({
      ...l,
      expiresAt: l.expiresAt?.toISOString() ?? null,
      updatedAt: l.updatedAt.toISOString(),
      categories: l.categories.map((c) => c.category),
    })),
  }
}

async function categoryIds(db: Db, slugs: Array<string>) {
  const rows = await db.category.findMany({
    where: { slug: { in: slugs }, active: true },
    select: { id: true },
  })
  if (rows.length !== new Set(slugs).size) {
    throw new ValidationError('One of the categories is not available.')
  }
  return rows.map((r) => r.id)
}

function expiresAtFor(
  data: ListingData,
  { allowPast }: { allowPast: boolean },
) {
  if (!data.expiresOn) return null
  if (!allowPast && data.expiresOn < todayInput()) {
    throw new ValidationError('The end date has already passed.')
  }
  return endOfDay(data.expiresOn)
}

export async function createListing(
  db: Db,
  actor: Actor,
  slug: string,
  data: ListingData,
) {
  const org = await assertCanManage(db, actor, slug)
  const ids = await categoryIds(db, data.categorySlugs)
  return db.listing.create({
    data: {
      organizationId: org.id,
      title: data.title,
      description: data.description || null,
      quantity: data.quantity ?? null,
      expiresAt: expiresAtFor(data, { allowPast: false }),
      categories: { create: ids.map((categoryId) => ({ categoryId })) },
    },
    select: { id: true },
  })
}

/** Load a listing and check the actor manages its org. */
async function listingForActor(db: Db, actor: Actor, listingId: string) {
  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, organization: { select: { slug: true } } },
  })
  if (!listing)
    throw new AuthError('You do not manage this listing.', 'FORBIDDEN')
  await assertCanManage(db, actor, listing.organization.slug)
  return listing
}

export async function updateListing(
  db: Db,
  actor: Actor,
  listingId: string,
  data: ListingData,
) {
  await listingForActor(db, actor, listingId)
  const ids = await categoryIds(db, data.categorySlugs)
  return db.listing.update({
    where: { id: listingId },
    data: {
      title: data.title,
      description: data.description || null,
      quantity: data.quantity ?? null,
      expiresAt: expiresAtFor(data, { allowPast: false }),
      categories: {
        deleteMany: {},
        create: ids.map((categoryId) => ({ categoryId })),
      },
    },
    select: { id: true },
  })
}

/**
 * Mark a listing as no longer needed, now. It stays in the org's history.
 * The database clock stamps the time, so search (which compares against the
 * database clock) never sees it as live because of clock skew with the app.
 */
export async function endListing(db: Db, actor: Actor, listingId: string) {
  await listingForActor(db, actor, listingId)
  await db.$executeRaw`
    update listings set expires_at = clock_timestamp(), updated_at = clock_timestamp()
    where id = ${listingId}::uuid`
  return { id: listingId }
}

export async function deleteListing(db: Db, actor: Actor, listingId: string) {
  await listingForActor(db, actor, listingId)
  await db.listing.delete({ where: { id: listingId } })
}

/**
 * Update an org's profile. The slug stays the same so links keep working.
 * A ZIP change moves the map location. Status is not touched (edits after
 * approval go live at once; see docs/mvp.md).
 */
export async function updateOrganizationProfile(
  db: Db,
  actor: Actor,
  slug: string,
  data: OrganizationData,
) {
  const org = await assertCanManage(db, actor, slug)
  const causes = await db.causeArea.findMany({
    where: { slug: { in: data.causeSlugs } },
    select: { id: true },
  })
  const before = await db.organization.findUniqueOrThrow({
    where: { id: org.id },
    select: { zip: true },
  })
  await db.organization.update({
    where: { id: org.id },
    data: {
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
      causes: {
        deleteMany: {},
        create: causes.map((c) => ({ causeAreaId: c.id })),
      },
      hours: {
        deleteMany: {},
        create: data.hours.map((h) => ({
          dayOfWeek: h.dayOfWeek,
          opensAt: timeOfDay(h.opensAt),
          closesAt: timeOfDay(h.closesAt),
        })),
      },
    },
  })
  const located =
    before.zip === data.zip ? null : await setLocationFromZip(db, org.id)
  return { slug: org.slug, located }
}
