import { Link, createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'
import { TextField } from '#/components/form-controls'
import {
  DetailList,
  EmptyState,
  FilterTab,
  FilterTabs,
  PageHeader,
  RecordCard,
  TabCount,
} from '#/components/page'
import {
  NOMINATION_LABELS,
  NominationStatusBadge,
} from '#/components/status-badge'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import {
  adminListNominations,
  adminUpdateNomination,
} from '#/functions/nominations'
import { useAction } from '#/hooks/use-action'
import { NOMINATION_STATUSES } from '#/lib/nomination-schema'
import type { NominationStatus } from '#/lib/nomination-schema'

export const Route = createFileRoute('/_authed/admin/nominations')({
  validateSearch: z.object({
    status: z.enum(NOMINATION_STATUSES).optional().catch(undefined),
  }),
  loaderDeps: ({ search }) => ({ status: search.status ?? 'NEW' }),
  loader: ({ deps }) => adminListNominations({ data: deps }),
  head: () => ({ meta: [{ title: 'Admin: nominations · Donate Good Stuff' }] }),
  component: AdminNominationsPage,
})

function AdminNominationsPage() {
  const { counts, nominations } = Route.useLoaderData()
  const status = Route.useSearch().status ?? 'NEW'

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Nominations"
        description="Organizations donors suggested. Contact them and invite them to register."
      />

      <FilterTabs label="Status">
        {NOMINATION_STATUSES.map((s) => (
          <FilterTab key={s} active={s === status}>
            <Link from={Route.fullPath} search={{ status: s }}>
              {NOMINATION_LABELS[s]} <TabCount n={counts[s]} />
            </Link>
          </FilterTab>
        ))}
      </FilterTabs>

      <div className="grid gap-3">
        {nominations.length === 0 ? (
          <EmptyState>No nominations here.</EmptyState>
        ) : (
          nominations.map((n) => <NominationCard key={n.id} nomination={n} />)
        )}
      </div>
    </div>
  )
}

type Nomination = Awaited<
  ReturnType<typeof adminListNominations>
>['nominations'][number]

function NominationCard({ nomination: n }: { nomination: Nomination }) {
  const update = useServerFn(adminUpdateNomination)
  const run = useAction()
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setSaving(true)
    await run(
      () =>
        update({
          data: {
            id: n.id,
            status: String(f.get('status')) as NominationStatus,
            adminNotes: String(f.get('adminNotes') ?? ''),
            organizationSlug: String(f.get('organizationSlug') ?? ''),
          },
        }),
      `${n.orgName}: saved`,
    )
    setSaving(false)
  }

  const nominator =
    [n.nominatorFirstName, n.nominatorLastName].filter(Boolean).join(' ') ||
    'Someone'
  const place = [n.address, n.city, n.state, n.zip].filter(Boolean).join(', ')
  const dates = [
    `Nominated ${new Date(n.createdAt).toLocaleDateString()}`,
    n.contactedAt &&
      `contacted ${new Date(n.contactedAt).toLocaleDateString()}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <RecordCard
      title={n.orgName}
      meta={dates}
      aside={<NominationStatusBadge status={n.status} />}
    >
      <DetailList
        items={[
          ['Location', place],
          [
            'Website',
            n.website && (
              <a
                href={n.website}
                target="_blank"
                rel="noreferrer noopener"
                className="text-primary underline"
              >
                {n.website}
              </a>
            ),
          ],
          [
            'Nominated by',
            `${nominator} · ${n.nominatorEmail}${n.nominatorPhone ? ` · ${n.nominatorPhone}` : ''}`,
          ],
          [
            'Became',
            n.organization && (
              <Link
                to="/manage/$slug"
                params={{ slug: n.organization.slug }}
                className="text-primary underline"
              >
                {n.organization.name}
              </Link>
            ),
          ],
        ]}
      />
      <form method="post" onSubmit={onSubmit} className="grid gap-3 pt-1">
        <div className="grid gap-2">
          <Label htmlFor={`notes-${n.id}`}>Notes</Label>
          <Textarea
            id={`notes-${n.id}`}
            name="adminNotes"
            rows={2}
            defaultValue={n.adminNotes ?? ''}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-2">
            <Label htmlFor={`status-${n.id}`}>Status</Label>
            <Select name="status" defaultValue={n.status}>
              <SelectTrigger id={`status-${n.id}`} className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NOMINATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {NOMINATION_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <TextField
            id={`org-${n.id}`}
            name="organizationSlug"
            label="Registered as (slug)"
            placeholder="e.g. example-food-shelf"
            defaultValue={n.organization?.slug ?? ''}
            className="w-64"
          />
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </RecordCard>
  )
}
