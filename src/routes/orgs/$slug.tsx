import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { getOrgProfile } from '#/functions/search'
import { DAY_NAMES, formatTime, isOpenNow } from '#/lib/hours'
import type { DayHours } from '#/lib/hours'

export const Route = createFileRoute('/orgs/$slug')({
  loader: ({ params }) => getOrgProfile({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? 'Organization'} · Donate Good Stuff` },
    ],
  }),
  notFoundComponent: () => (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold">Organization not found</h1>
      <p className="text-muted-foreground">
        It may have moved, or it is not listed yet.{' '}
        <Link to="/search" className="underline">
          Search again
        </Link>
      </p>
    </div>
  ),
  component: OrgProfilePage,
})

function OrgProfilePage() {
  const org = Route.useLoaderData()
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <Link to="/search" className="text-sm text-muted-foreground underline">
          ← Back to search
        </Link>
        <h1 className="text-3xl font-semibold">{org.name}</h1>
        <p className="max-w-prose text-muted-foreground">{org.mission}</p>
        <div className="flex flex-wrap gap-2">
          {org.pickup && <Badge variant="secondary">Pickup available</Badge>}
          {org.mailIn && <Badge variant="secondary">Accepts mail-in</Badge>}
          {org.byAppointment && (
            <Badge variant="outline">Drop-off by appointment</Badge>
          )}
          {org.causes.map((c) => (
            <Badge key={c} variant="outline">
              {c}
            </Badge>
          ))}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="grid content-start gap-3 md:col-span-2">
          <h2 className="text-lg font-medium">What they need now</h2>
          {org.listings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No current requests.
            </p>
          ) : (
            org.listings.map((l) => (
              <Card key={l.id} className="py-4">
                <CardContent className="grid gap-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">
                      {l.title}
                      {l.quantity ? ` (${l.quantity})` : ''}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {l.expiresAt
                        ? `Needed until ${new Date(l.expiresAt).toLocaleDateString()}`
                        : 'Ongoing need'}
                    </span>
                  </div>
                  {l.description && <p className="text-sm">{l.description}</p>}
                  <div className="flex flex-wrap gap-1">
                    {l.categories.map((c) => (
                      <Badge key={c} variant="outline" className="text-xs">
                        {c}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </section>

        <aside className="grid content-start gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Drop-off</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <address className="not-italic">
                {org.address}
                <br />
                {org.city}, {org.state} {org.zip}
              </address>
              <Hours hours={org.hours} byAppointment={org.byAppointment} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contact</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1 text-sm">
              <a href={`tel:${org.phone}`} className="underline">
                {org.phone}
              </a>
              <a href={`mailto:${org.email}`} className="underline">
                {org.email}
              </a>
              {org.website && (
                <a
                  href={org.website}
                  className="underline"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Website
                </a>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function Hours({
  hours,
  byAppointment,
}: {
  hours: Array<DayHours>
  byAppointment: boolean
}) {
  // "Open now" depends on the visitor's clock, so compute it after hydration
  // to avoid a server/client mismatch.
  const [openNow, setOpenNow] = useState<boolean | null>(null)
  useEffect(() => setOpenNow(isOpenNow(hours, new Date())), [hours])

  if (hours.length === 0) {
    return (
      <p className="text-muted-foreground">
        {byAppointment
          ? 'By appointment only. Contact them to arrange a drop-off.'
          : 'Hours not listed.'}
      </p>
    )
  }
  const byDay = new Map(hours.map((h) => [h.dayOfWeek, h]))
  return (
    <div className="grid gap-2">
      {openNow !== null && (
        <Badge
          variant={openNow ? 'default' : 'outline'}
          className="justify-self-start"
        >
          {openNow ? 'Open now' : 'Closed now'}
        </Badge>
      )}
      <table className="w-full">
        <tbody>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const h = byDay.get(d)
            return (
              <tr key={d}>
                <td className="py-0.5 pr-3">{DAY_NAMES[d]}</td>
                <td className="py-0.5 text-right text-muted-foreground">
                  {h
                    ? `${formatTime(h.opensAt)} – ${formatTime(h.closesAt)}`
                    : 'Closed'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground">Central time</p>
    </div>
  )
}
