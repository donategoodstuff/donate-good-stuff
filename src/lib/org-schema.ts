import { z } from 'zod'

export const US_STATES = [
  ['AL', 'Alabama'],
  ['AK', 'Alaska'],
  ['AZ', 'Arizona'],
  ['AR', 'Arkansas'],
  ['CA', 'California'],
  ['CO', 'Colorado'],
  ['CT', 'Connecticut'],
  ['DE', 'Delaware'],
  ['DC', 'District of Columbia'],
  ['FL', 'Florida'],
  ['GA', 'Georgia'],
  ['HI', 'Hawaii'],
  ['ID', 'Idaho'],
  ['IL', 'Illinois'],
  ['IN', 'Indiana'],
  ['IA', 'Iowa'],
  ['KS', 'Kansas'],
  ['KY', 'Kentucky'],
  ['LA', 'Louisiana'],
  ['ME', 'Maine'],
  ['MD', 'Maryland'],
  ['MA', 'Massachusetts'],
  ['MI', 'Michigan'],
  ['MN', 'Minnesota'],
  ['MS', 'Mississippi'],
  ['MO', 'Missouri'],
  ['MT', 'Montana'],
  ['NE', 'Nebraska'],
  ['NV', 'Nevada'],
  ['NH', 'New Hampshire'],
  ['NJ', 'New Jersey'],
  ['NM', 'New Mexico'],
  ['NY', 'New York'],
  ['NC', 'North Carolina'],
  ['ND', 'North Dakota'],
  ['OH', 'Ohio'],
  ['OK', 'Oklahoma'],
  ['OR', 'Oregon'],
  ['PA', 'Pennsylvania'],
  ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'],
  ['SD', 'South Dakota'],
  ['TN', 'Tennessee'],
  ['TX', 'Texas'],
  ['UT', 'Utah'],
  ['VT', 'Vermont'],
  ['VA', 'Virginia'],
  ['WA', 'Washington'],
  ['WV', 'West Virginia'],
  ['WI', 'Wisconsin'],
  ['WY', 'Wyoming'],
] as const

const STATE_CODES = US_STATES.map(([code]) => code) as [
  string,
  ...Array<string>,
]

/** "12-3456789" from "123456789" or "12-3456789". */
export function normalizeEin(input: string) {
  const digits = input.replace(/\D/g, '')
  return digits.length === 9 ? `${digits.slice(0, 2)}-${digits.slice(2)}` : null
}

/** Add https:// when the scheme is missing. Empty stays empty. */
export function normalizeWebsite(input: string) {
  const v = input.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : `https://${v}`
}

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

export const hoursSchema = z
  .array(
    z
      .object({
        dayOfWeek: z.number().int().min(0).max(6),
        opensAt: time,
        closesAt: time,
      })
      .refine(
        (h) => h.opensAt < h.closesAt,
        'Closing time must be after opening time',
      ),
  )
  .max(7)
  .refine(
    (hours) => new Set(hours.map((h) => h.dayOfWeek)).size === hours.length,
    'Each day can appear only once',
  )

/** Organization profile as entered by a nonprofit member. */
export const organizationInputSchema = z.object({
  name: z.string().trim().min(2, 'Enter the organization name').max(200),
  ein: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const ein = normalizeEin(v)
      if (!ein) {
        ctx.addIssue({
          code: 'custom',
          message: 'EIN must have 9 digits, like 12-3456789',
        })
        return z.NEVER
      }
      return ein
    }),
  mission: z
    .string()
    .trim()
    .min(10, 'Describe the mission in one sentence')
    .max(500),
  website: z
    .string()
    .trim()
    .max(300)
    .transform(normalizeWebsite)
    .pipe(
      z.union([z.literal(''), z.string().url('Enter a valid web address')]),
    ),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  phone: z
    .string()
    .trim()
    .regex(/^[\d\s()+.-]{7,20}$/, 'Enter a valid phone number'),
  address: z.string().trim().min(3, 'Enter the street address').max(200),
  city: z.string().trim().min(2, 'Enter the city').max(100),
  state: z.enum(STATE_CODES, { message: 'Choose a state' }),
  zip: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'Enter a 5-digit ZIP code'),
  byAppointment: z.boolean(),
  mailIn: z.boolean(),
  pickup: z.boolean(),
  causeSlugs: z.array(z.string().max(60)).max(30),
  hours: hoursSchema,
})

export type OrganizationInput = z.input<typeof organizationInputSchema>
export type OrganizationData = z.output<typeof organizationInputSchema>

/** URL slug from a name: "St. Paul Food Shelf!" → "st-paul-food-shelf". */
export function slugifyName(name: string) {
  return (
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)
      .replace(/-+$/g, '') || 'organization'
  )
}

// ---------- admin status changes ----------

export const STATUS_ACTIONS = [
  'approve',
  'reject',
  'suspend',
  'reinstate',
] as const
export type StatusAction = (typeof STATUS_ACTIONS)[number]
export type OrgStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'

/** Which actions an admin can take from each status, and where they lead. */
export const STATUS_TRANSITIONS: Record<
  OrgStatus,
  Partial<Record<StatusAction, OrgStatus>>
> = {
  PENDING: { approve: 'APPROVED', reject: 'REJECTED' },
  APPROVED: { suspend: 'SUSPENDED' },
  SUSPENDED: { reinstate: 'APPROVED' },
  REJECTED: { approve: 'APPROVED' },
}

export function nextStatus(
  from: OrgStatus,
  action: StatusAction,
): OrgStatus | null {
  return STATUS_TRANSITIONS[from][action] ?? null
}
