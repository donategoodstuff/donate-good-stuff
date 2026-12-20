import { z } from 'zod'

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2027-01-31')

/** A need a nonprofit posts. No expiry date = ongoing need. */
export const listingInputSchema = z.object({
  title: z.string().trim().min(2, 'Say what item you need').max(120),
  description: z.string().trim().max(1000).optional().default(''),
  categorySlugs: z
    .array(z.string().max(60))
    .min(1, 'Choose at least one category')
    .max(5, 'Choose up to 5 categories'),
  quantity: z.coerce
    .number()
    .int('Use a whole number')
    .min(1)
    .max(100_000)
    .optional(),
  /** Last day the item is needed, in Central time. Empty = ongoing. */
  expiresOn: z
    .union([z.literal(''), isoDate])
    .optional()
    .default(''),
})

export type ListingInput = z.input<typeof listingInputSchema>
export type ListingData = z.output<typeof listingInputSchema>

/** A listing is live when it has no expiry or the expiry is still ahead. */
export function isListingActive(
  expiresAt: Date | string | null,
  now = new Date(),
) {
  return expiresAt === null || new Date(expiresAt) > now
}
