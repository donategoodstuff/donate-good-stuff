import { z } from 'zod'
import { US_STATES, normalizeWebsite } from './org-schema'

const STATE_CODES = US_STATES.map(([code]) => code) as [
  string,
  ...Array<string>,
]
const optional = (max: number) =>
  z.string().trim().max(max).optional().default('')

/** Public "nominate an organization" form. Fields follow the old Caspio form. */
export const nominationInputSchema = z.object({
  orgName: z.string().trim().min(2, 'Enter the organization name').max(200),
  website: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default('')
    .transform(normalizeWebsite)
    .pipe(
      z.union([z.literal(''), z.string().url('Enter a valid web address')]),
    ),
  address: optional(200),
  city: optional(100),
  state: z
    .union([z.literal(''), z.enum(STATE_CODES)])
    .optional()
    .default(''),
  zip: z
    .union([
      z.literal(''),
      z.string().regex(/^\d{5}$/, 'Enter a 5-digit ZIP code'),
    ])
    .optional()
    .default(''),
  nominatorFirstName: optional(100),
  nominatorLastName: optional(100),
  nominatorEmail: z.string().trim().toLowerCase().email('Enter your email'),
  nominatorPhone: optional(30),
  /** Honeypot: hidden from people, filled in by bots. Must stay empty. */
  company: z.string().max(0).optional().default(''),
})

export type NominationInput = z.input<typeof nominationInputSchema>
export type NominationData = z.output<typeof nominationInputSchema>

export const NOMINATION_STATUSES = [
  'NEW',
  'CONTACTED',
  'REGISTERED',
  'DECLINED',
] as const
export type NominationStatus = (typeof NOMINATION_STATUSES)[number]

export const nominationUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(NOMINATION_STATUSES),
  adminNotes: z.string().trim().max(2000).optional().default(''),
  /** Slug of the org this nomination became, when status is REGISTERED. */
  organizationSlug: z.string().trim().max(200).optional().default(''),
})
