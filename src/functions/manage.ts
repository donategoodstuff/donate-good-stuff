import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { prisma } from '#/db'
import { listingInputSchema } from '#/lib/listing-schema'
import { organizationInputSchema } from '#/lib/org-schema'
import { AuthError, requireUser } from '#/server/middleware'
import {
  ValidationError,
  createListing,
  deleteListing,
  endListing,
  getManagedOrganization,
  updateListing,
  updateOrganizationProfile,
} from '#/server/org-management'

// Org members (and platform admins) manage an org's profile and listings.
// Every function checks access on the server via assertCanManage.

const slug = z.string().trim().min(1).max(200)
const id = z.string().uuid()

/** Turn ValidationError into a result the form can show; rethrow anything else. */
async function asResult<T>(fn: () => Promise<T>) {
  try {
    return { ok: true as const, value: await fn() }
  } catch (e) {
    if (e instanceof ValidationError)
      return { ok: false as const, error: e.message }
    throw e
  }
}

export const getManagedOrg = createServerFn({ method: 'GET' })
  .middleware([requireUser])
  .validator((input: unknown) => z.object({ slug }).parse(input))
  .handler(async ({ data, context }) => {
    try {
      return await getManagedOrganization(prisma, context.user, data.slug)
    } catch (e) {
      // Same answer for "not yours" and "does not exist".
      if (e instanceof AuthError) throw notFound()
      throw e
    }
  })

export const createOrgListing = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) =>
    z.object({ slug, listing: listingInputSchema }).parse(input),
  )
  .handler(({ data, context }) =>
    asResult(() =>
      createListing(prisma, context.user, data.slug, data.listing),
    ),
  )

export const updateOrgListing = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) =>
    z.object({ listingId: id, listing: listingInputSchema }).parse(input),
  )
  .handler(({ data, context }) =>
    asResult(() =>
      updateListing(prisma, context.user, data.listingId, data.listing),
    ),
  )

export const endOrgListing = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) => z.object({ listingId: id }).parse(input))
  .handler(({ data, context }) =>
    asResult(() => endListing(prisma, context.user, data.listingId)),
  )

export const deleteOrgListing = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) => z.object({ listingId: id }).parse(input))
  .handler(({ data, context }) =>
    asResult(() => deleteListing(prisma, context.user, data.listingId)),
  )

export const updateOrgProfile = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator((input: unknown) =>
    z.object({ slug, profile: organizationInputSchema }).parse(input),
  )
  .handler(({ data, context }) =>
    asResult(() =>
      updateOrganizationProfile(prisma, context.user, data.slug, data.profile),
    ),
  )
