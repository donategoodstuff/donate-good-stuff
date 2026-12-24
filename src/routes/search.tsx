import {
  Link,
  createFileRoute,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { PendingLabel } from '#/components/pending-label'
import { ResultsMap } from '#/components/results-map'
import { Alert, AlertDescription } from '#/components/ui/alert'
import {
  EmptyState,
  PageHeader,
  RecordCard,
  SectionTitle,
} from '#/components/page'
import { ServiceBadges } from '#/components/status-badge'
import {
  CheckboxField,
  FieldShell,
  FormActions,
  SelectField,
  TextField,
} from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { listCategories, searchOrgs } from '#/functions/search'
import { cn } from '#/lib/utils'
import {
  ALL_CATEGORIES,
  DEFAULT_DISTANCE,
  DISTANCE_OPTIONS,
  hasOrigin,
  searchParamsSchema,
} from '#/lib/search-params'
import type { SearchParams, SearchResultOrg } from '#/lib/search-params'
import {
  markOpenedFromSearch,
  rememberScroll,
  rememberSearch,
  takeScroll,
} from '#/lib/last-search'

export const Route = createFileRoute('/search')({
  validateSearch: searchParamsSchema,
  loaderDeps: ({ search }) => search,
  // Coming back from an organization shows the cached results at once.
  staleTime: 60_000,
  loader: async ({ deps }) => {
    const [categories, results] = await Promise.all([
      listCategories(),
      searchOrgs({ data: deps }),
    ])
    return { categories, results }
  },
  head: () => ({
    meta: [{ title: 'Find where to donate · Donate Good Stuff' }],
  }),
  component: SearchPage,
})

function SearchPage() {
  const search = Route.useSearch()
  const { categories, results } = Route.useLoaderData()
  const navigate = useNavigate({ from: Route.fullPath })
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const usingLocation = !search.zip && search.lat !== undefined
  const href = useRouterState({ select: (st) => st.location.href })
  // "Back to search" on an organization page returns here, filters and all.
  useEffect(() => {
    // The page stays mounted while the next page loads: only remember /search URLs.
    if (hasOrigin(search) && href.startsWith('/search')) rememberSearch(href)
  }, [href, search])
  // Back from an organization: put the list where it was.
  useLayoutEffect(() => {
    const y = takeScroll(window.location.pathname + window.location.search)
    if (y === null) return
    window.scrollTo(0, y)
    // The router may reset the scroll after this render; set it once more.
    requestAnimationFrame(() => window.scrollTo(0, y))
  }, [])
  const searching = useRouterState({
    // Only a search in progress, not a click through to an organization.
    select: (st) => st.isLoading && st.location.pathname === '/search',
  })

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const text = (k: string) => String(f.get(k) ?? '').trim() || undefined
    const zip = text('zip')
    const next: SearchParams = {
      zip,
      // Keep coordinates only when no zip was typed.
      lat: zip ? undefined : search.lat,
      lng: zip ? undefined : search.lng,
      mi: Number(f.get('mi')) || DEFAULT_DISTANCE,
      q: text('q'),
      cat: text('cat') === ALL_CATEGORIES ? undefined : text('cat'),
      org: text('org'),
      pickup: f.get('pickup') === 'on' ? true : undefined,
    }
    navigate({ search: next })
  }

  function useMyLocation() {
    if (!('geolocation' in navigator)) {
      setGeoError('Your browser cannot share its location. Enter a zip code.')
      return
    }
    setLocating(true)
    setGeoError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        navigate({
          search: (prev) => ({
            ...prev,
            zip: undefined,
            lat: Number(pos.coords.latitude.toFixed(4)),
            lng: Number(pos.coords.longitude.toFixed(4)),
          }),
        })
      },
      () => {
        setLocating(false)
        setGeoError('Could not get your location. Enter a zip code instead.')
      },
      { timeout: 10_000, maximumAge: 300_000 },
    )
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Where can I donate?"
        description="Find nearby organizations that need what you have."
      />

      <form
        method="get"
        key={JSON.stringify(search)}
        onSubmit={onSubmit}
        className="grid gap-4 rounded-[calc(var(--radius)*1.5)] border bg-card p-5 shadow-sm md:grid-cols-6"
      >
        <FieldShell id="zip" label="ZIP code" className="md:col-span-2">
          <div className="flex gap-2">
            <Input
              id="zip"
              name="zip"
              inputMode="numeric"
              pattern="\d{5}"
              maxLength={5}
              placeholder={usingLocation ? 'Using your location' : '55101'}
              defaultValue={search.zip ?? ''}
              required={!usingLocation}
            />
            <Button
              type="button"
              variant="outline"
              onClick={useMyLocation}
              disabled={locating}
              title="Use my location"
            >
              {locating ? 'Locating…' : 'Near me'}
            </Button>
          </div>
        </FieldShell>
        <SelectField
          label="Distance"
          name="mi"
          defaultValue={String(search.mi ?? DEFAULT_DISTANCE)}
          options={DISTANCE_OPTIONS.map((d) => ({
            value: String(d),
            label: `${d} miles`,
          }))}
        />
        <TextField
          label="Item"
          name="q"
          placeholder="e.g. winter coats, bike, laptop"
          defaultValue={search.q ?? ''}
          className="md:col-span-3"
        />
        <SelectField
          label="Category"
          name="cat"
          defaultValue={search.cat ?? ALL_CATEGORIES}
          options={[
            { value: ALL_CATEGORIES, label: 'All categories' },
            ...categories.map((c) => ({ value: c.slug, label: c.name })),
          ]}
          className="md:col-span-2"
        />
        <TextField
          label="Organization"
          name="org"
          placeholder="Name contains…"
          defaultValue={search.org ?? ''}
          className="md:col-span-2"
        />
        <FormActions className="items-end md:col-span-2">
          <CheckboxField
            name="pickup"
            label="Pickup available"
            defaultChecked={search.pickup === true}
            className="h-9 w-auto"
          />
          <Button type="submit" className="ml-auto" disabled={searching}>
            <PendingLabel pending={searching}>Search</PendingLabel>
          </Button>
        </FormActions>
      </form>

      {geoError && (
        <Alert variant="destructive">
          <AlertDescription>{geoError}</AlertDescription>
        </Alert>
      )}

      <div
        aria-busy={searching}
        className="transition-opacity duration-200 aria-busy:opacity-60"
      >
        <Results results={results} params={search} />
      </div>

      <p className="text-sm text-muted-foreground">
        Didn't find a favorite organization?{' '}
        <Link to="/nominate" className="underline">
          Nominate it
        </Link>{' '}
        and we'll invite them.
      </p>
    </div>
  )
}

function Results({
  results,
  params,
}: {
  results: Awaited<ReturnType<typeof searchOrgs>>
  params: SearchParams
}) {
  if (results.status === 'idle' || !hasOrigin(params)) {
    return (
      <EmptyState>
        Enter your ZIP code, or use your location, to see organizations near
        you.
      </EmptyState>
    )
  }
  if (results.status === 'unknown-zip') {
    return (
      <Alert>
        <AlertDescription>
          We don't know ZIP code {results.zip} yet. Try a nearby ZIP code.
        </AlertDescription>
      </Alert>
    )
  }

  const { nearby, mailIn, radiusMiles, origin } = results
  return <OkResults {...{ nearby, mailIn, radiusMiles, origin, params }} />
}

function OkResults({
  nearby,
  mailIn,
  radiusMiles,
  origin,
  params,
}: {
  nearby: Array<SearchResultOrg>
  mailIn: Array<SearchResultOrg>
  radiusMiles: number
  origin: { lat: number; lng: number }
  params: SearchParams
}) {
  const [active, setActive] = useState<string | null>(null)
  const highlight = Boolean(params.q || params.cat)
  // Cards fade in the first time only. Coming back to a search already seen
  // in this tab shows them as they were.
  const listKey = JSON.stringify(params)
  const animate = useMemo(() => !seenSearches.has(listKey), [listKey])
  useEffect(() => {
    seenSearches.add(listKey)
  }, [listKey])
  return (
    // The heading sits above the cards only, so the map lines up with the first card.
    <div className="grid gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
      <SectionTitle className="lg:col-start-1 lg:row-start-1">
        {nearby.length} {nearby.length === 1 ? 'organization' : 'organizations'}{' '}
        within {radiusMiles} miles
      </SectionTitle>
      {/* A new search remounts the list (so it fades in again) but keeps the map. */}
      <div key={listKey} className="grid gap-8 lg:col-start-1 lg:row-start-2">
        <section aria-label="Nearby organizations" className="grid gap-3">
          {nearby.length === 0 ? (
            <EmptyState
              action={
                <p className="text-sm">
                  Know an organization that should be here?{' '}
                  <Link to="/nominate" className="text-primary underline">
                    Nominate it
                  </Link>
                  .
                </p>
              }
            >
              <p>No matches nearby. Try:</p>
              <ul className="ml-5 list-disc">
                <li>a larger distance</li>
                <li>a broader word, like "instrument" instead of "flute"</li>
                <li>a category instead of an item</li>
              </ul>
            </EmptyState>
          ) : (
            nearby.map((o, i) => (
              <ResultCard
                key={o.id}
                org={o}
                index={i}
                n={i + 1}
                highlight={highlight}
                animate={animate}
                onActive={setActive}
              />
            ))
          )}
        </section>

        {mailIn.length > 0 && (
          <section className="grid gap-3">
            <SectionTitle description="These organizations are farther away but take mailed donations.">
              Accepts donations by mail
            </SectionTitle>
            {mailIn.map((o, i) => (
              <ResultCard
                key={o.id}
                org={o}
                index={nearby.length + i}
                highlight={highlight}
                animate={animate}
              />
            ))}
          </section>
        )}
      </div>

      {nearby.length > 0 && (
        <ResultsMap
          origin={origin}
          pins={nearby.map((o, i) => ({ ...o, n: i + 1 }))}
          activeId={active}
          className="order-first mb-3 h-64 sm:h-80 lg:sticky lg:top-24 lg:order-none lg:col-start-2 lg:row-start-2 lg:mb-0 lg:h-[calc(100dvh-8rem)]"
        />
      )}
    </div>
  )
}

/** Searches whose results already faded in, in this tab. */
const seenSearches = new Set<string>()

/**
 * One result. Fades in, 50 ms apart (see .fade-in). On hover the border and
 * shadow deepen and its map pin turns amber; the card does not move.
 * Nearby results carry the number of their map pin.
 */
function ResultCard({
  org,
  index,
  n,
  highlight,
  animate,
  onActive,
}: {
  org: SearchResultOrg
  index: number
  n?: number
  highlight: boolean
  animate: boolean
  onActive?: (id: string | null) => void
}) {
  const [first, ...rest] = org.matchedListings
  return (
    <RecordCard
      // The whole card is the link (see the title's ::after).
      className={cn(
        'group relative transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-md',
        animate && 'fade-in',
      )}
      style={
        {
          '--i': index,
        } as React.CSSProperties
      }
      title={
        <span className="flex items-center gap-2.5">
          {n !== undefined && (
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground transition-colors group-hover:bg-amber group-hover:text-amber-foreground"
            >
              {n}
            </span>
          )}
          <Link
            to="/orgs/$slug"
            params={{ slug: org.slug }}
            onClick={() => {
              markOpenedFromSearch(org.slug)
              rememberScroll(
                window.location.pathname + window.location.search,
                window.scrollY,
              )
            }}
            onMouseEnter={() => onActive?.(org.id)}
            onMouseLeave={() => onActive?.(null)}
            onFocus={() => onActive?.(org.id)}
            onBlur={() => onActive?.(null)}
            className="text-primary underline-offset-4 after:absolute after:inset-0 after:rounded-xl group-hover:underline"
          >
            {org.name}
          </Link>
        </span>
      }
      aside={`${org.city}, ${org.state} · ${org.miles.toFixed(1)} mi`}
    >
      <ServiceBadges
        pickup={org.pickup}
        mailIn={org.mailIn}
        byAppointment={org.byAppointment}
      />
      {first && (
        <p>
          <span className="text-muted-foreground">Needs: </span>
          <span className={highlight ? 'match-mark' : undefined}>{first}</span>
          {rest.map((t) => ` · ${t}`).join('')}
          {org.matchCount > org.matchedListings.length &&
            ` · +${org.matchCount - org.matchedListings.length} more`}
        </p>
      )}
    </RecordCard>
  )
}
