import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { prisma } from '#/db'
import { requireAdmin } from '#/server/middleware'
import { supabaseAdmin } from '#/server/supabase'
import type { Prisma } from '#/generated/prisma/client'

const PAGE_SIZE = 25

export const listUsers = createServerFn({ method: 'GET' })
  .middleware([requireAdmin])
  .validator((input: unknown) =>
    z
      .object({
        q: z.string().trim().max(200).optional(),
        page: z.coerce.number().int().min(1).default(1),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    const where: Prisma.ProfileWhereInput = data.q
      ? {
          OR: [
            { email: { contains: data.q, mode: 'insensitive' } },
            { firstName: { contains: data.q, mode: 'insensitive' } },
            { lastName: { contains: data.q, mode: 'insensitive' } },
          ],
        }
      : {}
    const [total, users] = await prisma.$transaction([
      prisma.profile.count({ where }),
      prisma.profile.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (data.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          status: true,
          createdAt: true,
          _count: { select: { memberships: true } },
        },
      }),
    ])
    return {
      users: users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
        orgCount: u._count.memberships,
      })),
      total,
      page: data.page,
      pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    }
  })

const target = z.object({ userId: z.string().uuid() })

/** Disable or re-enable a user. Disabling also bans them in Supabase Auth. */
export const setUserStatus = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator((input: unknown) =>
    target.extend({ status: z.enum(['ACTIVE', 'DISABLED']) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    if (data.userId === context.user.id) {
      return { ok: false as const, error: 'You cannot disable yourself.' }
    }
    const { error } = await supabaseAdmin().auth.admin.updateUserById(
      data.userId,
      { ban_duration: data.status === 'DISABLED' ? '876000h' : 'none' },
    )
    if (error) return { ok: false as const, error: error.message }
    await prisma.profile.update({
      where: { id: data.userId },
      data: { status: data.status },
    })
    return { ok: true as const }
  })

/** Grant or revoke platform admin. */
export const setUserRole = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator((input: unknown) =>
    target.extend({ role: z.enum(['USER', 'ADMIN']) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    if (data.userId === context.user.id && data.role !== 'ADMIN') {
      return {
        ok: false as const,
        error: 'You cannot remove your own admin role.',
      }
    }
    await prisma.profile.update({
      where: { id: data.userId },
      data: { role: data.role },
    })
    return { ok: true as const }
  })
