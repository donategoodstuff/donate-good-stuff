import { Badge } from '#/components/ui/badge'

const LABELS = {
  PENDING: 'Waiting for review',
  APPROVED: 'Live in search',
  REJECTED: 'Not approved',
  SUSPENDED: 'Suspended',
} as const

export function OrgStatusBadge({ status }: { status: keyof typeof LABELS }) {
  const variant =
    status === 'APPROVED'
      ? 'default'
      : status === 'PENDING'
        ? 'secondary'
        : 'destructive'
  return <Badge variant={variant}>{LABELS[status]}</Badge>
}
