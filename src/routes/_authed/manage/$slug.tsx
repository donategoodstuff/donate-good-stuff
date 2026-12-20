import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import {
  EmptyState,
  PageHeader,
  SectionNav,
  sectionNavItem,
} from '#/components/page'
import { OrgStatusBadge } from '#/components/status-badge'
import { Button } from '#/components/ui/button'
import { getManagedOrg } from '#/functions/manage'

// Layout for an org's manage pages. Access is checked on the server
// (getManagedOrg → assertCanManage): members and platform admins only.
export const Route = createFileRoute('/_authed/manage/$slug')({
  loader: ({ params }) => getManagedOrg({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [{ title: `Manage ${loaderData?.name ?? ''} · Donate Good Stuff` }],
  }),
  notFoundComponent: () => (
    <div className="grid gap-6">
      <PageHeader title="Organization not found" />
      <EmptyState
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/my-organizations">Back to my organizations</Link>
          </Button>
        }
      >
        You can't manage this organization.
      </EmptyState>
    </div>
  ),
  component: ManageLayout,
})

function ManageLayout() {
  const org = Route.useLoaderData()
  const showReason =
    org.statusReason &&
    (org.status === 'REJECTED' || org.status === 'SUSPENDED')
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={
          <Link to="/my-organizations" className="underline">
            ← My organizations
          </Link>
        }
        title={org.name}
        badge={<OrgStatusBadge status={org.status} />}
        description={
          org.status === 'PENDING'
            ? 'You can add listings now. They appear in search once an admin approves your organization.'
            : showReason
              ? `Reason: ${org.statusReason}`
              : undefined
        }
        actions={
          org.status === 'APPROVED' && (
            <Button asChild variant="outline" size="sm">
              <Link to="/orgs/$slug" params={{ slug: org.slug }}>
                View public page
              </Link>
            </Button>
          )
        }
      />
      <SectionNav label="Manage organization">
        <Button asChild variant="ghost" size="sm" className={sectionNavItem}>
          <Link
            to="/manage/$slug"
            params={{ slug: org.slug }}
            activeOptions={{ exact: true }}
          >
            Listings
          </Link>
        </Button>
        <Button asChild variant="ghost" size="sm" className={sectionNavItem}>
          <Link to="/manage/$slug/profile" params={{ slug: org.slug }}>
            Profile
          </Link>
        </Button>
        <Button asChild variant="ghost" size="sm" className={sectionNavItem}>
          <Link to="/manage/$slug/members" params={{ slug: org.slug }}>
            Members
          </Link>
        </Button>
      </SectionNav>
      <Outlet />
    </div>
  )
}
