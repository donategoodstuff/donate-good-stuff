import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { z } from 'zod'
import { prisma } from '#/db'
import { searchParamsSchema } from '#/lib/search-params'
import { getOrganizationProfile } from '#/server/organizations'
import { searchOrganizations } from '#/server/search'

// Public (no sign-in) server functions for donors.

export const searchOrgs = createServerFn({ method: 'GET' })
  .validator((input: unknown) => searchParamsSchema.parse(input ?? {}))
  .handler(({ data }) => searchOrganizations(prisma, data))

export const listCategories = createServerFn({ method: 'GET' }).handler(() =>
  prisma.category.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
    select: { slug: true, name: true },
  }),
)

export const getOrgProfile = createServerFn({ method: 'GET' })
  .validator((input: unknown) =>
    z.object({ slug: z.string().trim().min(1).max(200) }).parse(input),
  )
  .handler(async ({ data }) => {
    const profile = await getOrganizationProfile(prisma, data.slug)
    if (!profile) throw notFound()
    return profile
  })
