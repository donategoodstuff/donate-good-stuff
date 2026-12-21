import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'
import {
  DetailList,
  EmptyState,
  FilterTab,
  FilterTabs,
  PageHeader,
  RecordCard,
  SearchBox,
  TabCount,
} from '#/components/page'
import { OrgStatusBadge } from '#/components/status-badge'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { FormActions, TextField } from '#/components/form-controls'
import { adminChangeOrgStatus, adminListOrgs } from '#/functions/organizations'
import { useAction } from '#/hooks/use-action'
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
    <div className="grid gap-6">
      <PageHeader
        title="Organizations"
        description="Review new organizations and manage the directory."
        actions={
          <SearchBox
            placeholder="Name, EIN, or city"
            defaultValue={search.q}
            onSearch={(q) => navigate({ search: (prev) => ({ ...prev, q }) })}
          />
        }
      />

      <FilterTabs label="Status">
        {TABS.map((t) => (
          <FilterTab key={t.status} active={t.status === status}>
            <Link
              from={Route.fullPath}
              search={(prev) => ({ ...prev, status: t.status })}
            >
              {t.label} <TabCount n={counts[t.status]} />
            </Link>
          </FilterTab>
        ))}
      </FilterTabs>

      <div className="grid gap-3">
        {orgs.length === 0 ? (
          <EmptyState>No organizations here.</EmptyState>
        ) : (
          orgs.map((o) => <OrgReviewCard key={o.id} org={o} />)
        )}
      </div>
    </div>
  )
}

type Org = Awaited<ReturnType<typeof adminListOrgs>>['orgs'][number]

function OrgReviewCard({ org }: { org: Org }) {
  const changeStatus = useServerFn(adminChangeOrgStatus)
  const run = useAction()
  const [reasonFor, setReasonFor] = useState<StatusAction | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const actions = Object.keys(
    STATUS_TRANSITIONS[org.status],
  ) as Array<StatusAction>

  async function act(action: StatusAction) {
    if (NEEDS_REASON.includes(action) && reasonFor !== action) {
      setReasonFor(action)
      return
    }
    setBusy(true)
    const ok = await run(
      () =>
        changeStatus({
          data: { organizationId: org.id, action, reason: reason || undefined },
        }),
      `${org.name}: ${ACTION_DONE[action]}`,
    )
    setBusy(false)
    if (ok) {
      setReasonFor(null)
      setReason('')
    }
  }

  const owners =
    org.owners
      .map(
        (u) => [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email,
      )
      .join(', ') || '—'

  return (
    <RecordCard
      title={org.name}
      meta={`EIN ${org.ein} · registered ${new Date(org.createdAt).toLocaleDateString()}`}
      aside={
        <>
          {!org.hasLocation && (
            <Badge variant="destructive" title="ZIP code not in the zip table">
              No map location
            </Badge>
          )}
          <OrgStatusBadge status={org.status} />
        </>
      }
      actions={
        <>
          {actions.map((a) => (
            <Button
              key={a}
              size="sm"
              variant={NEEDS_REASON.includes(a) ? 'outline' : 'default'}
              disabled={busy || reasonFor === a}
              onClick={() => act(a)}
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
        </>
      }
    >
      <p>{org.mission}</p>
      <DetailList
        items={[
          ['Address', `${org.address}, ${org.city}, ${org.state} ${org.zip}`],
          ['Contact', `${org.email} · ${org.phone}`],
          [
            'Website',
            org.website && (
              <a
                href={org.website}
                target="_blank"
                rel="noreferrer noopener"
                className="text-primary underline"
              >
                {org.website}
              </a>
            ),
          ],
          ['Owner', owners],
          ['Reason', org.statusReason],
        ]}
      />
      {reasonFor && (
        <form
          method="post"
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void act(reasonFor)
          }}
        >
          <TextField
            autoFocus
            id={`reason-${org.id}`}
            name="reason"
            label={`Reason to ${reasonFor} (shown to the organization)`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="max-w-md"
          />
          <FormActions className="w-auto">
            <Button type="submit" variant="destructive" disabled={busy}>
              Confirm {ACTION_LABEL[reasonFor].toLowerCase()}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReasonFor(null)}
            >
              Cancel
            </Button>
          </FormActions>
        </form>
      )}
    </RecordCard>
  )
}
