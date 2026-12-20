import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import {
  EmptyState,
  PageHeader,
  RecordCard,
  SectionTitle,
} from '#/components/page'
import { ServiceBadges, TagList } from '#/components/status-badge'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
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
    <div className="grid gap-6">
      <PageHeader title="Organization not found" />
      <EmptyState
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/search">Search again</Link>
          </Button>
        }
      >
        It may have moved, or it is not listed yet.
      </EmptyState>
    </div>
  ),
  component: OrgProfilePage,
})

function OrgProfilePage() {
  const org = Route.useLoaderData()
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={
          <Link to="/search" className="underline">
            ← Back to search
          </Link>
        }
        title={org.name}
        description={org.mission}
      />
      <div className="grid gap-2">
        <ServiceBadges
          pickup={org.pickup}
          mailIn={org.mailIn}
          byAppointment={org.byAppointment}
        />
        <TagList tags={org.causes} />
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="grid content-start gap-3 md:col-span-2">
          <SectionTitle count={org.listings.length}>
            What they need now
          </SectionTitle>
          {org.listings.length === 0 ? (
            <EmptyState>No current requests.</EmptyState>
          ) : (
            org.listings.map((l) => (
              <RecordCard
                key={l.id}
                title={`${l.title}${l.quantity ? ` (${l.quantity})` : ''}`}
                aside={
                  l.expiresAt
                    ? `Needed until ${new Date(l.expiresAt).toLocaleDateString()}`
                    : 'Ongoing need'
                }
              >
                {l.description && <p>{l.description}</p>}
                <TagList tags={l.categories} />
              </RecordCard>
            ))
          )}
        </section>

        <aside className="grid content-start gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Drop-off</CardTitle>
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
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1 text-sm">
              <a href={`tel:${org.phone}`} className="text-primary underline">
                {org.phone}
              </a>
              <a
                href={`mailto:${org.email}`}
                className="text-primary underline"
              >
                {org.email}
              </a>
              {org.website && (
                <a
                  href={org.website}
                  className="text-primary underline"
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
          variant={openNow ? 'amber' : 'outline'}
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
