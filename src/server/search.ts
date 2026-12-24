import { Prisma } from '#/generated/prisma/client'
import { DEFAULT_DISTANCE, hasOrigin } from '#/lib/search-params'
import type { PrismaClient } from '#/generated/prisma/client'
import type {
  SearchParams,
  SearchResponse,
  SearchResultOrg,
} from '#/lib/search-params'

// Anything with $queryRaw: the client or an interactive transaction.
type Db = Pick<PrismaClient, '$queryRaw'>

const METERS_PER_MILE = 1609.344
const MAX_RESULTS = 100

/** Escape LIKE wildcards in user input. */
function likePattern(text: string) {
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
}

/**
 * Donor search. Approved orgs within the radius, plus mail-in orgs at any
 * distance. With an item (`q`) or category, only orgs with a matching,
 * unexpired listing are returned. Sorted by distance, then text match.
 */
export async function searchOrganizations(
  db: Db,
  params: SearchParams,
): Promise<SearchResponse> {
  if (!hasOrigin(params)) return { status: 'idle' }

  const radiusMiles = params.mi ?? DEFAULT_DISTANCE
  let origin: Prisma.Sql
  let point: { lat: number; lng: number }
  if (params.zip) {
    const found = await db.$queryRaw<Array<{ lat: number; lng: number }>>`
      select ST_Y(location::geometry)::float8 as lat, ST_X(location::geometry)::float8 as lng
      from zip_codes where zip = ${params.zip}`
    if (found.length === 0) return { status: 'unknown-zip', zip: params.zip }
    point = found[0]
    origin = Prisma.sql`(select location from zip_codes where zip = ${params.zip})`
  } else {
    point = { lat: params.lat!, lng: params.lng! }
    origin = Prisma.sql`ST_SetSRID(ST_MakePoint(${params.lng}, ${params.lat}), 4326)::geography`
  }

  const q = params.q || undefined
  const cat = params.cat || undefined
  const filtersListings = Boolean(q || cat)

  const rows = await db.$queryRaw<Array<SearchResultOrg>>`
    with origin as (select ${origin} as loc),
    matching as (
      select l.id, l.organization_id, l.title,
        ${q ? Prisma.sql`ts_rank(d.doc, websearch_to_tsquery('english', ${q}))` : Prisma.sql`0`} as rank
      from listings l
      cross join lateral (
        select to_tsvector('english',
          l.title || ' ' || coalesce(l.description, '') || ' ' ||
          coalesce((select string_agg(c.name, ' ')
                    from listing_categories lc join categories c on c.id = lc.category_id
                    where lc.listing_id = l.id), '')
        ) as doc
      ) d
      where (l.expires_at is null or l.expires_at > statement_timestamp())
        ${q ? Prisma.sql`and d.doc @@ websearch_to_tsquery('english', ${q})` : Prisma.empty}
        ${
          cat
            ? Prisma.sql`and exists (
                select 1 from listing_categories lc join categories c on c.id = lc.category_id
                where lc.listing_id = l.id and c.slug = ${cat})`
            : Prisma.empty
        }
    )
    select o.id, o.slug, o.name, o.city, o.state, o.zip,
      o.mail_in as "mailIn", o.pickup, o.by_appointment as "byAppointment",
      (ST_Distance(o.location, origin.loc) / ${METERS_PER_MILE})::float8 as miles,
      ST_Y(o.location::geometry)::float8 as lat,
      ST_X(o.location::geometry)::float8 as lng,
      count(m.id)::int as "matchCount",
      coalesce(
        (array_agg(m.title order by m.rank desc, m.title) filter (where m.id is not null))[1:3],
        '{}'
      ) as "matchedListings"
    from organizations o
    cross join origin
    left join matching m on m.organization_id = o.id
    where o.status = 'APPROVED'
      and o.location is not null
      and origin.loc is not null
      and (o.mail_in or ST_DWithin(o.location, origin.loc, ${radiusMiles * METERS_PER_MILE}))
      ${params.org ? Prisma.sql`and o.name ilike ${likePattern(params.org)}` : Prisma.empty}
      ${params.pickup ? Prisma.sql`and o.pickup` : Prisma.empty}
    group by o.id, origin.loc
    ${filtersListings ? Prisma.sql`having count(m.id) > 0` : Prisma.empty}
    order by miles asc, max(m.rank) desc nulls last, o.name asc
    limit ${MAX_RESULTS}`

  const nearby = rows.filter((r) => r.miles <= radiusMiles)
  const mailIn = rows.filter((r) => r.miles > radiusMiles)
  return { status: 'ok', radiusMiles, origin: point, nearby, mailIn }
}
