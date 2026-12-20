import { Badge } from '#/components/ui/badge'

// One place for status labels and colors, so every list shows status the same way.

type Variant = 'default' | 'secondary' | 'destructive' | 'outline' | 'soft'

const ORG: Record<string, { label: string; variant: Variant }> = {
  PENDING: { label: 'Waiting for review', variant: 'secondary' },
  APPROVED: { label: 'Live in search', variant: 'default' },
  REJECTED: { label: 'Not approved', variant: 'destructive' },
  SUSPENDED: { label: 'Suspended', variant: 'destructive' },
}

const NOMINATION: Record<string, { label: string; variant: Variant }> = {
  NEW: { label: 'New', variant: 'secondary' },
  CONTACTED: { label: 'Contacted', variant: 'soft' },
  REGISTERED: { label: 'Registered', variant: 'default' },
  DECLINED: { label: 'Declined', variant: 'outline' },
}

export const NOMINATION_LABELS = Object.fromEntries(
  Object.entries(NOMINATION).map(([k, v]) => [k, v.label]),
) as Record<'NEW' | 'CONTACTED' | 'REGISTERED' | 'DECLINED', string>

export function OrgStatusBadge({ status }: { status: keyof typeof ORG }) {
  const s = ORG[status]
  return <Badge variant={s.variant}>{s.label}</Badge>
}

export function NominationStatusBadge({
  status,
}: {
  status: keyof typeof NOMINATION
}) {
  const s = NOMINATION[status]
  return <Badge variant={s.variant}>{s.label}</Badge>
}

export function RoleBadge({
  role,
}: {
  role: 'OWNER' | 'MEMBER' | 'ADMIN' | 'USER'
}) {
  const label = {
    OWNER: 'Owner',
    MEMBER: 'Member',
    ADMIN: 'Admin',
    USER: 'User',
  }[role]
  return (
    <Badge
      variant={role === 'OWNER' || role === 'ADMIN' ? 'default' : 'secondary'}
    >
      {label}
    </Badge>
  )
}

/** How an org takes donations. Same labels and colors on search and profiles. */
export function ServiceBadges({
  pickup,
  mailIn,
  byAppointment,
}: {
  pickup: boolean
  mailIn: boolean
  byAppointment: boolean
}) {
  if (!pickup && !mailIn && !byAppointment) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {pickup && <Badge variant="soft">Pickup available</Badge>}
      {mailIn && <Badge variant="soft">Accepts mail-in</Badge>}
      {byAppointment && <Badge variant="soft">Drop-off by appointment</Badge>}
    </div>
  )
}

/** Categories and cause areas: outlined chips. */
export function TagList({ tags }: { tags: Array<string> }) {
  if (tags.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <Badge key={t} variant="outline">
          {t}
        </Badge>
      ))}
    </div>
  )
}
