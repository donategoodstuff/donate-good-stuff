import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { prisma } from '#/db'
import { STATUS_ACTIONS, organizationInputSchema } from '#/lib/org-schema'
import { requireAdmin, requireUser } from '#/server/middleware'
import {
  StatusChangeError,
  changeOrganizationStatus,
  registerOrganization,
} from '#/server/org-registration'

// ---------- nonprofit members ----------

export const listCauseAreas = createServerFn({ method: 'GET' }).handler(() =>
  prisma.causeArea.findMany({
    orderBy: { sortOrder: 'asc' },
    select: { slug: true, name: true },
  }),
)

export const registerOrg = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) => organizationInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const org = await registerOrganization(prisma, context.user.id, data)
    return { ok: true as const, slug: org.slug, located: org.located }
  })

/** Organizations the signed-in user belongs to. */
export const listMyOrgs = createServerFn({ method: 'GET' })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const memberships = await prisma.membership.findMany({
      where: { userId: context.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        role: true,
        organization: {
          select: {
            slug: true,
            name: true,
            status: true,
            statusReason: true,
            city: true,
            state: true,
            createdAt: true,
            _count: { select: { listings: true } },
          },
        },
      },
    })
    return memberships.map((m) => ({
      role: m.role,
      ...m.organization,
      createdAt: m.organization.createdAt.toISOString(),
      listingCount: m.organization._count.listings,
    }))
  })

// ---------- platform admins ----------

const statusFilter = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'])

export const adminListOrgs = createServerFn({ method: 'GET' })
  .middleware([requireAdmin])
  .validator((input: unknown) =>
    z
      .object({
        status: statusFilter.default('PENDING'),
        q: z.string().trim().max(200).optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    const [counts, orgs] = await Promise.all([
      prisma.organization.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.organization.findMany({
        where: {
          status: data.status,
          ...(data.q
            ? {
                OR: [
                  { name: { contains: data.q, mode: 'insensitive' } },
                  { ein: { contains: data.q } },
                  { city: { contains: data.q, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: data.status === 'PENDING' ? 'asc' : 'desc' },
        take: 100,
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
          createdAt: true,
          memberships: {
            where: { role: 'OWNER' },
            select: {
              user: {
                select: { email: true, firstName: true, lastName: true },
              },
            },
          },
        },
      }),
    ])
    // Orgs without a location never show in search; flag them for the admin.
    const ids = orgs.map((o) => o.id)
    const located = ids.length
      ? await prisma.$queryRaw<Array<{ id: string }>>`
          select id::text from organizations where location is not null and id = any(${ids}::uuid[])`
      : []
    const locatedIds = new Set(located.map((r) => r.id))
    return {
      counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
      orgs: orgs.map((o) => ({
        ...o,
        createdAt: o.createdAt.toISOString(),
        owners: o.memberships.map((m) => m.user),
        hasLocation: locatedIds.has(o.id),
      })),
    }
  })

export const adminChangeOrgStatus = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator((input: unknown) =>
    z
      .object({
        organizationId: z.string().uuid(),
        action: z.enum(STATUS_ACTIONS),
        reason: z.string().trim().max(500).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    try {
      const org = await changeOrganizationStatus(prisma, {
        ...data,
        adminId: context.user.id,
      })
      return { ok: true as const, status: org.status }
    } catch (e) {
      if (e instanceof StatusChangeError)
        return { ok: false as const, error: e.message }
      throw e
    }
  })
