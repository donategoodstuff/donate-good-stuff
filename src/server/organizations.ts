import type { PrismaClient } from '#/generated/prisma/client'
import type { DayHours } from '#/lib/hours'

/** "HH:MM" from a Postgres `time` that Prisma returns as a 1970-01-01 UTC Date. */
const hhmm = (d: Date) => d.toISOString().slice(11, 16)

export type OrganizationProfile = {
  slug: string
  name: string
  mission: string
  website: string | null
  email: string
  phone: string
  address: string
  city: string
  state: string
  zip: string
  mailIn: boolean
  pickup: boolean
  byAppointment: boolean
  hours: Array<DayHours>
  causes: Array<string>
  listings: Array<{
    id: string
    title: string
    description: string | null
    quantity: number | null
    expiresAt: string | null
    categories: Array<string>
  }>
}

/** Public profile of an approved org, with its unexpired listings. Null if not public. */
export async function getOrganizationProfile(
  db: PrismaClient,
  slug: string,
): Promise<OrganizationProfile | null> {
  const org = await db.organization.findFirst({
    where: { slug, status: 'APPROVED' },
    select: {
      slug: true,
      name: true,
      mission: true,
      website: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      zip: true,
      mailIn: true,
      pickup: true,
      byAppointment: true,
      hours: { orderBy: { dayOfWeek: 'asc' } },
      causes: {
        select: { causeArea: { select: { name: true, sortOrder: true } } },
      },
      listings: {
        where: { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          description: true,
          quantity: true,
          expiresAt: true,
          categories: { select: { category: { select: { name: true } } } },
        },
      },
    },
  })
  if (!org) return null

  return {
    ...org,
    hours: org.hours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      opensAt: hhmm(h.opensAt),
      closesAt: hhmm(h.closesAt),
    })),
    causes: org.causes
      .map((c) => c.causeArea)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => c.name),
    listings: org.listings.map((l) => ({
      ...l,
      expiresAt: l.expiresAt?.toISOString() ?? null,
      categories: l.categories.map((c) => c.category.name),
    })),
  }
}
