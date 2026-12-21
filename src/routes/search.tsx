import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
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
import {
  ALL_CATEGORIES,
  DEFAULT_DISTANCE,
  DISTANCE_OPTIONS,
  hasOrigin,
  searchParamsSchema,
} from '#/lib/search-params'
import type { SearchParams, SearchResultOrg } from '#/lib/search-params'

export const Route = createFileRoute('/search')({
  validateSearch: searchParamsSchema,
  loaderDeps: ({ search }) => search,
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
          <Button type="submit" className="ml-auto">
            Search
          </Button>
        </FormActions>
      </form>

      {geoError && (
        <Alert variant="destructive">
          <AlertDescription>{geoError}</AlertDescription>
        </Alert>
      )}

      <Results results={results} params={search} />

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

  const { nearby, mailIn, radiusMiles } = results
  return (
    <div className="grid gap-8">
      <section className="grid gap-3">
        <SectionTitle>
          {nearby.length}{' '}
          {nearby.length === 1 ? 'organization' : 'organizations'} within{' '}
          {radiusMiles} miles
        </SectionTitle>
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
          nearby.map((o, i) => <ResultCard key={o.id} org={o} index={i} />)
        )}
      </section>

      {mailIn.length > 0 && (
        <section className="grid gap-3">
          <SectionTitle description="These organizations are farther away but take mailed donations.">
            Accepts donations by mail
          </SectionTitle>
          {mailIn.map((o, i) => (
            <ResultCard key={o.id} org={o} index={nearby.length + i} />
          ))}
        </section>
      )}
    </div>
  )
}

/** Cards fade in one after another; the first 6 are staggered, the rest wait 240 ms. */
const STAGGER_MS = 40
const STAGGER_MAX = 6

function ResultCard({ org, index }: { org: SearchResultOrg; index: number }) {
  return (
    <RecordCard
      // The whole card is the link (see the title's ::after), so it lifts on hover.
      className="group relative animate-enter transition-[border-color,box-shadow,translate] duration-200 ease-out hover:border-primary/40 hover:shadow-md motion-safe:hover:-translate-y-0.5"
      style={{
        animationDelay: `${Math.min(index, STAGGER_MAX) * STAGGER_MS}ms`,
      }}
      title={
        <Link
          to="/orgs/$slug"
          params={{ slug: org.slug }}
          className="text-primary underline-offset-4 after:absolute after:inset-0 after:rounded-xl group-hover:underline"
        >
          {org.name}
        </Link>
      }
      aside={`${org.city}, ${org.state} · ${org.miles.toFixed(1)} mi`}
    >
      <ServiceBadges
        pickup={org.pickup}
        mailIn={org.mailIn}
        byAppointment={org.byAppointment}
      />
      {org.matchedListings.length > 0 && (
        <p>
          <span className="text-muted-foreground">Needs: </span>
          {org.matchedListings.join(' · ')}
          {org.matchCount > org.matchedListings.length &&
            ` · +${org.matchCount - org.matchedListings.length} more`}
        </p>
      )}
    </RecordCard>
  )
}
