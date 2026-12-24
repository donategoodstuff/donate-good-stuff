import { z } from 'zod'

export const DISTANCE_OPTIONS = [5, 10, 25, 50, 100] as const
export const DEFAULT_DISTANCE = 25
/** Select value for "All categories" (Radix Select items cannot be ''). */
export const ALL_CATEGORIES = 'all'

// The router parses search params as JSON, so "55104" arrives as a number.
// Turn numbers back into strings before validating text fields.
const text = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'number' ? String(v) : v),
    z.string().trim().max(max).optional(),
  )

/** URL search params for /search. Shared by the route and the server function. */
export const searchParamsSchema = z.object({
  zip: z
    .preprocess(
      (v) => (typeof v === 'number' ? String(v).padStart(5, '0') : v),
      z
        .string()
        .trim()
        .regex(/^\d{5}$/, 'Enter a 5-digit zip code')
        .optional(),
    )
    .catch(undefined),
  lat: z.coerce.number().min(-90).max(90).optional().catch(undefined),
  lng: z.coerce.number().min(-180).max(180).optional().catch(undefined),
  mi: z.coerce.number().int().min(1).max(500).optional().catch(undefined),
  q: text(100).catch(undefined),
  cat: text(60)
    .transform((v) => (v === ALL_CATEGORIES ? undefined : v))
    .optional()
    .catch(undefined),
  org: text(100).catch(undefined),
  pickup: z.coerce.boolean().optional().catch(undefined),
})

export type SearchParams = z.infer<typeof searchParamsSchema>

/** A search can run once there is a place to measure from. */
export function hasOrigin(p: SearchParams) {
  return Boolean(p.zip) || (p.lat !== undefined && p.lng !== undefined)
}

export type SearchResultOrg = {
  id: string
  slug: string
  name: string
  city: string
  state: string
  zip: string
  mailIn: boolean
  pickup: boolean
  byAppointment: boolean
  miles: number
  /** Map position of the drop-off. */
  lat: number
  lng: number
  matchCount: number
  matchedListings: Array<string>
}

export type SearchResponse =
  | { status: 'idle' }
  | { status: 'unknown-zip'; zip: string }
  | {
      status: 'ok'
      radiusMiles: number
      /** Where the search is measured from (ZIP center or the donor's location). */
      origin: { lat: number; lng: number }
      nearby: Array<SearchResultOrg>
      mailIn: Array<SearchResultOrg>
    }
