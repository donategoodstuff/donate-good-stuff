import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { OrgStatusBadge } from '#/components/status-badge'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { getManagedOrg } from '#/functions/manage'

// Layout for an org's manage pages. Access is checked on the server
// (getManagedOrg → assertCanManage): members and platform admins only.
export const Route = createFileRoute('/_authed/manage/$slug')({
  loader: ({ params }) => getManagedOrg({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [{ title: `Manage ${loaderData?.name ?? ''} · Donate Good Stuff` }],
  }),
  notFoundComponent: () => (
    <Alert variant="destructive">
      <AlertDescription>
        You can't manage this organization.{' '}
        <Link to="/my-organizations" className="underline">
          Back to my organizations
        </Link>
      </AlertDescription>
    </Alert>
  ),
  component: ManageLayout,
})

function ManageLayout() {
  const org = Route.useLoaderData()
  const tab = 'text-muted-foreground hover:text-foreground'
  const active = { className: 'text-foreground underline underline-offset-4' }
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <Link
          to="/my-organizations"
          className="text-sm text-muted-foreground underline"
        >
          ← My organizations
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{org.name}</h1>
          <OrgStatusBadge status={org.status} />
        </div>
        {org.status === 'PENDING' && (
          <p className="text-sm text-muted-foreground">
            You can add listings now. They appear in search once an admin
            approves your organization.
          </p>
        )}
        {org.statusReason &&
          (org.status === 'REJECTED' || org.status === 'SUSPENDED') && (
            <p className="text-sm">
              <span className="text-muted-foreground">Reason: </span>
              {org.statusReason}
            </p>
          )}
      </div>
      <nav className="flex gap-4 border-b pb-2 text-sm">
        <Link
          to="/manage/$slug"
          params={{ slug: org.slug }}
          className={tab}
          activeProps={active}
          activeOptions={{ exact: true }}
        >
          Listings
        </Link>
        <Link
          to="/manage/$slug/profile"
          params={{ slug: org.slug }}
          className={tab}
          activeProps={active}
        >
          Profile
        </Link>
        <Link
          to="/manage/$slug/members"
          params={{ slug: org.slug }}
          className={tab}
          activeProps={active}
        >
          Members
        </Link>
        {org.status === 'APPROVED' && (
          <Link
            to="/orgs/$slug"
            params={{ slug: org.slug }}
            className={`${tab} ml-auto`}
          >
            View public page
          </Link>
        )}
      </nav>
      <Outlet />
    </div>
  )
}
