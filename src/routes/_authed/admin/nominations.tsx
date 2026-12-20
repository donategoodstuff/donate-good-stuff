import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { errorMessage } from '#/components/auth-card'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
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
import { NOMINATION_STATUSES } from '#/lib/nomination-schema'
import type { NominationStatus } from '#/lib/nomination-schema'

const LABEL: Record<NominationStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  REGISTERED: 'Registered',
  DECLINED: 'Declined',
}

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
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Nominations</h1>
      <nav className="flex flex-wrap gap-2">
        {NOMINATION_STATUSES.map((s) => (
          <Button
            key={s}
            asChild
            size="sm"
            variant={s === status ? 'default' : 'outline'}
          >
            <Link from={Route.fullPath} search={{ status: s }}>
              {LABEL[s]} ({counts[s] ?? 0})
            </Link>
          </Button>
        ))}
      </nav>
      {nominations.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        nominations.map((n) => <NominationCard key={n.id} nomination={n} />)
      )}
    </div>
  )
}

type Nomination = Awaited<
  ReturnType<typeof adminListNominations>
>['nominations'][number]

function NominationCard({ nomination: n }: { nomination: Nomination }) {
  const router = useRouter()
  const update = useServerFn(adminUpdateNomination)
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setSaving(true)
    try {
      const r = await update({
        data: {
          id: n.id,
          status: String(f.get('status')) as NominationStatus,
          adminNotes: String(f.get('adminNotes') ?? ''),
          organizationSlug: String(f.get('organizationSlug') ?? ''),
        },
      })
      if (!r.ok) return toast.error(r.error)
      toast.success(`${n.orgName}: saved`)
      await router.invalidate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const nominator =
    [n.nominatorFirstName, n.nominatorLastName].filter(Boolean).join(' ') ||
    'Someone'
  const place = [n.address, n.city, n.state, n.zip].filter(Boolean).join(', ')

  return (
    <Card className="py-4">
      <CardContent className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-medium">{n.orgName}</span>
          <span className="text-xs text-muted-foreground">
            Nominated {new Date(n.createdAt).toLocaleDateString()}
            {n.contactedAt &&
              ` · contacted ${new Date(n.contactedAt).toLocaleDateString()}`}
          </span>
        </div>
        <div className="grid gap-1 text-sm text-muted-foreground">
          {place && <span>{place}</span>}
          {n.website && (
            <a
              href={n.website}
              target="_blank"
              rel="noreferrer noopener"
              className="underline"
            >
              {n.website}
            </a>
          )}
          <span>
            By {nominator} · {n.nominatorEmail}
            {n.nominatorPhone && ` · ${n.nominatorPhone}`}
          </span>
          {n.organization && (
            <span>
              Became{' '}
              <Link
                to="/manage/$slug"
                params={{ slug: n.organization.slug }}
                className="underline"
              >
                {n.organization.name}
              </Link>
            </span>
          )}
        </div>
        <form
          method="post"
          onSubmit={onSubmit}
          className="grid gap-3 md:grid-cols-[auto_1fr_auto_auto] md:items-end"
        >
          <div className="grid gap-2">
            <Label htmlFor={`status-${n.id}`}>Status</Label>
            <Select name="status" defaultValue={n.status}>
              <SelectTrigger id={`status-${n.id}`} className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NOMINATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`notes-${n.id}`}>Notes</Label>
            <Textarea
              id={`notes-${n.id}`}
              name="adminNotes"
              rows={1}
              defaultValue={n.adminNotes ?? ''}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`org-${n.id}`}>Registered as (slug)</Label>
            <Input
              id={`org-${n.id}`}
              name="organizationSlug"
              placeholder="e.g. example-food-shelf"
              defaultValue={n.organization?.slug ?? ''}
              className="w-52"
            />
          </div>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
