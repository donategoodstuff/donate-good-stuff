import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { Checkbox } from '#/components/ui/checkbox'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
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
      <div>
        <h1 className="text-4xl font-semibold">Where can I donate?</h1>
        <p className="text-sm text-muted-foreground">
          Find nearby organizations that need what you have.
        </p>
      </div>

      <form
        method="get"
        key={JSON.stringify(search)}
        onSubmit={onSubmit}
        className="grid gap-4 rounded-[calc(var(--radius)*1.5)] border bg-card p-5 shadow-sm md:grid-cols-6"
      >
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="zip">ZIP code</Label>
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
        </div>
        <div className="grid gap-2">
          <Label htmlFor="mi">Distance</Label>
          <Select
            name="mi"
            defaultValue={String(search.mi ?? DEFAULT_DISTANCE)}
          >
            <SelectTrigger id="mi" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DISTANCE_OPTIONS.map((d) => (
                <SelectItem key={d} value={String(d)}>
                  {d} miles
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2 md:col-span-3">
          <Label htmlFor="q">Item</Label>
          <Input
            id="q"
            name="q"
            placeholder="e.g. winter coats, bike, laptop"
            defaultValue={search.q ?? ''}
          />
        </div>
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="cat">Category</Label>
          <Select name="cat" defaultValue={search.cat ?? ALL_CATEGORIES}>
            <SelectTrigger id="cat" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="org">Organization</Label>
          <Input
            id="org"
            name="org"
            placeholder="Name contains…"
            defaultValue={search.org ?? ''}
          />
        </div>
        <div className="flex items-end gap-4 md:col-span-2">
          <div className="flex h-9 items-center gap-2">
            <Checkbox
              id="pickup"
              name="pickup"
              defaultChecked={search.pickup === true}
            />
            <Label htmlFor="pickup" className="font-normal">
              Pickup available
            </Label>
          </div>
          <Button type="submit" className="ml-auto">
            Search
          </Button>
        </div>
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
      <p className="text-sm text-muted-foreground">
        Enter your ZIP code, or use your location, to see organizations near
        you.
      </p>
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
        <h2 className="text-lg font-medium">
          {nearby.length}{' '}
          {nearby.length === 1 ? 'organization' : 'organizations'} within{' '}
          {radiusMiles} miles
        </h2>
        {nearby.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            <p>No matches nearby. Try:</p>
            <ul className="ml-5 list-disc">
              <li>a larger distance</li>
              <li>a broader word, like "instrument" instead of "flute"</li>
              <li>a category instead of an item</li>
            </ul>
            <p className="mt-2">
              Know an organization that should be here?{' '}
              <Link to="/nominate" className="underline">
                Nominate it
              </Link>
              .
            </p>
          </div>
        ) : (
          nearby.map((o) => <ResultCard key={o.id} org={o} />)
        )}
      </section>

      {mailIn.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-lg font-medium">Accepts donations by mail</h2>
          <p className="-mt-2 text-sm text-muted-foreground">
            These organizations are farther away but take mailed donations.
          </p>
          {mailIn.map((o) => (
            <ResultCard key={o.id} org={o} />
          ))}
        </section>
      )}
    </div>
  )
}

function ResultCard({ org }: { org: SearchResultOrg }) {
  return (
    <Card className="py-4">
      <CardContent className="grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Link
            to="/orgs/$slug"
            params={{ slug: org.slug }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {org.name}
          </Link>
          <span className="text-sm text-muted-foreground">
            {org.city}, {org.state} · {org.miles.toFixed(1)} mi
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {org.pickup && <Badge variant="soft">Pickup available</Badge>}
          {org.mailIn && <Badge variant="soft">Accepts mail-in</Badge>}
          {org.byAppointment && <Badge variant="outline">By appointment</Badge>}
        </div>
        {org.matchedListings.length > 0 && (
          <p className="text-sm">
            <span className="text-muted-foreground">Needs: </span>
            {org.matchedListings.join(' · ')}
            {org.matchCount > org.matchedListings.length &&
              ` · +${org.matchCount - org.matchedListings.length} more`}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
