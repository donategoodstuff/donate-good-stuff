import { Link, createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  DetailList,
  EmptyState,
  PageHeader,
  RecordCard,
} from '#/components/page'
import { OrgStatusBadge, RoleBadge } from '#/components/status-badge'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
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
      <PageHeader
        title="My organizations"
        actions={
          <Button asChild>
            <Link to="/register-organization">Register an organization</Link>
          </Button>
        }
      />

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
        <EmptyState
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/register-organization">
                Register your organization
              </Link>
            </Button>
          }
        >
          You are not part of any organization yet.
        </EmptyState>
      ) : (
        <div className="grid gap-3">
          {orgs.map((o) => (
            <RecordCard
              key={o.slug}
              title={o.name}
              meta={`${o.city}, ${o.state} · registered ${new Date(o.createdAt).toLocaleDateString()}`}
              aside={
                <>
                  <RoleBadge role={o.role} />
                  <OrgStatusBadge status={o.status} />
                </>
              }
              actions={
                <>
                  <Button asChild size="sm">
                    <Link to="/manage/$slug" params={{ slug: o.slug }}>
                      Manage listings and profile
                    </Link>
                  </Button>
                  {o.status === 'APPROVED' && (
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/orgs/$slug" params={{ slug: o.slug }}>
                        View public page
                      </Link>
                    </Button>
                  )}
                </>
              }
            >
              <DetailList
                items={[
                  [
                    'Listings',
                    `${o.listingCount} ${o.listingCount === 1 ? 'listing' : 'listings'}`,
                  ],
                  [
                    'Reason',
                    (o.status === 'REJECTED' || o.status === 'SUSPENDED') &&
                      o.statusReason,
                  ],
                ]}
              />
            </RecordCard>
          ))}
        </div>
      )}
    </div>
  )
}
