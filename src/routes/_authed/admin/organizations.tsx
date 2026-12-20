import {
  Link,
  createFileRoute,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { errorMessage } from '#/components/auth-card'
import { OrgStatusBadge } from '#/components/status-badge'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { adminChangeOrgStatus, adminListOrgs } from '#/functions/organizations'
import { STATUS_TRANSITIONS } from '#/lib/org-schema'
import type { OrgStatus, StatusAction } from '#/lib/org-schema'

const TABS: Array<{ status: OrgStatus; label: string }> = [
  { status: 'PENDING', label: 'Waiting for review' },
  { status: 'APPROVED', label: 'Approved' },
  { status: 'SUSPENDED', label: 'Suspended' },
  { status: 'REJECTED', label: 'Rejected' },
]

export const Route = createFileRoute('/_authed/admin/organizations')({
  validateSearch: z.object({
    status: z
      .enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'])
      .optional()
      .catch(undefined),
    q: z.string().optional().catch(undefined),
  }),
  loaderDeps: ({ search }) => ({
    status: search.status ?? 'PENDING',
    q: search.q,
  }),
  loader: ({ deps }) => adminListOrgs({ data: deps }),
  head: () => ({
    meta: [{ title: 'Admin: organizations · Donate Good Stuff' }],
  }),
  component: AdminOrganizationsPage,
})

const ACTION_LABEL: Record<StatusAction, string> = {
  approve: 'Approve',
  reject: 'Reject',
  suspend: 'Suspend',
  reinstate: 'Reinstate',
}
const ACTION_DONE: Record<StatusAction, string> = {
  approve: 'approved',
  reject: 'rejected',
  suspend: 'suspended',
  reinstate: 'reinstated',
}
const NEEDS_REASON: Array<StatusAction> = ['reject', 'suspend']

function AdminOrganizationsPage() {
  const { counts, orgs } = Route.useLoaderData()
  const search = Route.useSearch()
  const status = search.status ?? 'PENDING'
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold">Organizations</h1>
        <form
          method="get"
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const q = String(
              new FormData(e.currentTarget).get('q') ?? '',
            ).trim()
            navigate({ search: (prev) => ({ ...prev, q: q || undefined }) })
          }}
        >
          <Input
            name="q"
            placeholder="Name, EIN, or city"
            defaultValue={search.q ?? ''}
            className="w-56"
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </div>

      <nav className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button
            key={t.status}
            asChild
            size="sm"
            variant={t.status === status ? 'default' : 'outline'}
          >
            <Link
              from={Route.fullPath}
              search={(prev) => ({ ...prev, status: t.status })}
            >
              {t.label} ({counts[t.status] ?? 0})
            </Link>
          </Button>
        ))}
      </nav>

      {orgs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        orgs.map((o) => <OrgReviewCard key={o.id} org={o} />)
      )}
    </div>
  )
}

type Org = Awaited<ReturnType<typeof adminListOrgs>>['orgs'][number]

function OrgReviewCard({ org }: { org: Org }) {
  const router = useRouter()
  const changeStatus = useServerFn(adminChangeOrgStatus)
  const [reasonFor, setReasonFor] = useState<StatusAction | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const actions = Object.keys(
    STATUS_TRANSITIONS[org.status],
  ) as Array<StatusAction>

  async function run(action: StatusAction) {
    if (NEEDS_REASON.includes(action) && reasonFor !== action) {
      setReasonFor(action)
      return
    }
    setBusy(true)
    try {
      const result = await changeStatus({
        data: { organizationId: org.id, action, reason: reason || undefined },
      })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(`${org.name}: ${ACTION_DONE[action]}`)
      setReasonFor(null)
      setReason('')
      await router.invalidate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="py-4">
      <CardContent className="grid gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="font-medium">{org.name}</div>
            <div className="text-sm text-muted-foreground">
              EIN {org.ein} · registered{' '}
              {new Date(org.createdAt).toLocaleDateString()}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!org.hasLocation && (
              <Badge
                variant="destructive"
                title="ZIP code not in the zip table"
              >
                No map location
              </Badge>
            )}
            <OrgStatusBadge status={org.status} />
          </div>
        </div>
        <p className="text-sm">{org.mission}</p>
        <div className="grid gap-1 text-sm text-muted-foreground md:grid-cols-2">
          <span>
            {org.address}, {org.city}, {org.state} {org.zip}
          </span>
          <span>
            {org.email} · {org.phone}
          </span>
          {org.website && (
            <a
              href={org.website}
              target="_blank"
              rel="noreferrer noopener"
              className="underline"
            >
              {org.website}
            </a>
          )}
          <span>
            Owner:{' '}
            {org.owners
              .map(
                (u) =>
                  [u.firstName, u.lastName].filter(Boolean).join(' ') ||
                  u.email,
              )
              .join(', ') || '—'}
          </span>
        </div>
        {org.statusReason && (
          <p className="text-sm">
            <span className="text-muted-foreground">Reason: </span>
            {org.statusReason}
          </p>
        )}

        {reasonFor && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              autoFocus
              placeholder={`Reason to ${reasonFor} (shown to the organization)`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="max-w-md"
            />
            <Button
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={() => run(reasonFor)}
            >
              Confirm {ACTION_LABEL[reasonFor].toLowerCase()}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setReasonFor(null)}
            >
              Cancel
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <Button
              key={a}
              size="sm"
              variant={NEEDS_REASON.includes(a) ? 'outline' : 'default'}
              disabled={busy || reasonFor === a}
              onClick={() => run(a)}
            >
              {ACTION_LABEL[a]}
            </Button>
          ))}
          <Button asChild size="sm" variant="ghost">
            <Link to="/manage/$slug" params={{ slug: org.slug }}>
              Manage
            </Link>
          </Button>
          {org.status === 'APPROVED' && (
            <Button asChild size="sm" variant="ghost">
              <Link to="/orgs/$slug" params={{ slug: org.slug }}>
                View public page
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
