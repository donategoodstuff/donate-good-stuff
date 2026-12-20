import { Link, createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { OrgStatusBadge } from '#/components/status-badge'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { listMyOrgs } from '#/functions/organizations'

export const Route = createFileRoute('/_authed/my-organizations')({
  validateSearch: z.object({
    registered: z.string().optional().catch(undefined),
    nolocation: z.boolean().optional().catch(undefined),
  }),
  loader: () => listMyOrgs(),
  head: () => ({ meta: [{ title: 'My organizations · Donate Good Stuff' }] }),
  component: MyOrganizationsPage,
})

function MyOrganizationsPage() {
  const orgs = Route.useLoaderData()
  const { registered, nolocation } = Route.useSearch()

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold">My organizations</h1>
        <Button asChild>
          <Link to="/register-organization">Register an organization</Link>
        </Button>
      </div>

      {registered && (
        <Alert>
          <AlertDescription>
            Thanks! Your organization is registered and waiting for review. It
            will appear in search once an admin approves it.
            {nolocation &&
              ' We could not place your ZIP code on the map yet, so an admin will fix the location before it shows in search.'}
          </AlertDescription>
        </Alert>
      )}

      {orgs.length === 0 ? (
        <p className="text-muted-foreground">
          You are not part of any organization yet.
        </p>
      ) : (
        <div className="grid gap-3">
          {orgs.map((o) => (
            <Card key={o.slug} className="py-4">
              <CardContent className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{o.name}</span>
                  <OrgStatusBadge status={o.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {o.city}, {o.state} ·{' '}
                  {o.role === 'OWNER' ? 'Owner' : 'Member'} · {o.listingCount}{' '}
                  {o.listingCount === 1 ? 'listing' : 'listings'} · registered{' '}
                  {new Date(o.createdAt).toLocaleDateString()}
                </p>
                {o.statusReason &&
                  (o.status === 'REJECTED' || o.status === 'SUSPENDED') && (
                    <p className="text-sm">
                      <span className="text-muted-foreground">Reason: </span>
                      {o.statusReason}
                    </p>
                  )}
                <Link
                  to="/manage/$slug"
                  params={{ slug: o.slug }}
                  className="text-sm underline"
                >
                  Manage listings and profile
                </Link>
                {o.status === 'APPROVED' && (
                  <Link
                    to="/orgs/$slug"
                    params={{ slug: o.slug }}
                    className="text-sm underline"
                  >
                    View public page
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
