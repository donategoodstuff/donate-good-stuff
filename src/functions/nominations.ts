import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { prisma } from '#/db'
import {
  NOMINATION_STATUSES,
  nominationInputSchema,
  nominationUpdateSchema,
} from '#/lib/nomination-schema'
import { requireAdmin } from '#/server/middleware'
import {
  createNomination,
  listNominations,
  updateNomination,
} from '#/server/nominations'
import { ValidationError } from '#/server/org-management'

/** Public: anyone can nominate an organization. */
export const submitNomination = createServerFn({ method: 'POST' })
  .validator((input: unknown) => nominationInputSchema.parse(input))
  .handler(async ({ data }) => {
    await createNomination(prisma, data)
    return { ok: true as const }
  })

export const adminListNominations = createServerFn({ method: 'GET' })
  .middleware([requireAdmin])
  .validator((input: unknown) =>
    z
      .object({ status: z.enum(NOMINATION_STATUSES).default('NEW') })
      .parse(input ?? {}),
  )
  .handler(({ data }) => listNominations(prisma, data.status))

export const adminUpdateNomination = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator((input: unknown) => nominationUpdateSchema.parse(input))
  .handler(async ({ data }) => {
    try {
      const n = await updateNomination(prisma, data)
      return { ok: true as const, status: n.status }
    } catch (e) {
      if (e instanceof ValidationError)
        return { ok: false as const, error: e.message }
      throw e
    }
  })
