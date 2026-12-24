// Shared page building blocks. Every page uses these, so titles, section
// headings, sub-navigation, filter tabs, record cards and empty states look the
// same everywhere. Rules: docs/brand.md → "Layout components".
import { Search } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { cn } from '#/lib/utils'

/** Page title row: title, optional description, optional actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  badge,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  /** Small line above the title, e.g. a back link. */
  eyebrow?: React.ReactNode
  /** Shown next to the title, e.g. a status badge. */
  badge?: React.ReactNode
  className?: string
}) {
  return (
    <header className={cn('grid gap-2', className)}>
      {eyebrow && (
        <div className="text-sm text-muted-foreground">{eyebrow}</div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
            {badge}
          </div>
          {description && (
            <p className="max-w-prose text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {actions}
          </div>
        )}
      </div>
    </header>
  )
}

/** Section heading inside a page (lists, groups of cards). */
export function SectionTitle({
  children,
  count,
  description,
  className,
}: {
  children: React.ReactNode
  count?: number
  description?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('grid gap-1', className)}>
      <h2 className="text-xl font-semibold">
        {children}
        {count !== undefined && (
          <span className="ml-2 font-sans text-base font-normal text-muted-foreground">
            ({count})
          </span>
        )}
      </h2>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
    </div>
  )
}

/**
 * Sub-navigation (Admin: Users/Organizations/Nominations; Manage:
 * Listings/Profile/Members). Children are `Button asChild` + `Link`; the
 * current page is styled from TanStack Link's data-status="active".
 */
export function SectionNav({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        'flex flex-wrap items-center gap-1 border-b pb-2',
        className,
      )}
    >
      {children}
    </nav>
  )
}

/** Class names for a SectionNav item (pass to Button asChild). */
export const sectionNavItem =
  'text-muted-foreground data-[status=active]:bg-secondary data-[status=active]:text-secondary-foreground'

/** Filter tabs with counts (status filters). Children are FilterTab. */
export function FilterTabs({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {children}
    </nav>
  )
}

/** One filter tab. Wrap a Link: `<FilterTab active><Link …>Label <TabCount n={3} /></Link></FilterTab>`. */
export function FilterTab({
  active,
  children,
}: {
  active: boolean
  children: React.ReactNode
}) {
  return (
    <Button
      asChild
      size="sm"
      variant={active ? 'default' : 'outline'}
      aria-current={active ? 'page' : undefined}
    >
      {children}
    </Button>
  )
}

/** Count shown inside a FilterTab. */
export function TabCount({ n }: { n: number | undefined }) {
  return <span className="tabular-nums opacity-80">{n ?? 0}</span>
}

/**
 * The record card used for every list item: orgs, nominations, members,
 * invites, listings, search results.
 */
export function RecordCard({
  title,
  meta,
  aside,
  children,
  actions,
  muted = false,
  className,
  style,
}: {
  title: React.ReactNode
  /** Small line under the title (ids, dates, location). */
  meta?: React.ReactNode
  /** Top-right: status badge, distance, date. */
  aside?: React.ReactNode
  children?: React.ReactNode
  /** Bottom row of buttons. */
  actions?: React.ReactNode
  /** Faded, for ended or inactive items. */
  muted?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <Card
      className={cn('gap-3 py-4', muted && 'opacity-70', className)}
      style={style}
    >
      <CardContent className="grid gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="grid gap-0.5">
            <div className="font-semibold">{title}</div>
            {meta && (
              <div className="text-sm text-muted-foreground">{meta}</div>
            )}
          </div>
          {aside && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {aside}
            </div>
          )}
        </div>
        {children && <div className="grid gap-2 text-[15px]">{children}</div>}
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </CardContent>
    </Card>
  )
}

/** "Nothing here" message for empty lists. */
export function EmptyState({
  children,
  action,
}: {
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="grid justify-items-start gap-3 rounded-[var(--radius)] border border-dashed bg-card/60 p-6 text-muted-foreground">
      <div>{children}</div>
      {action}
    </div>
  )
}

/** Search box for list pages (admin users, admin organizations). */
export function SearchBox({
  placeholder,
  defaultValue,
  onSearch,
}: {
  placeholder: string
  defaultValue?: string
  onSearch: (q: string | undefined) => void
}) {
  return (
    <form
      method="get"
      role="search"
      className="flex w-full gap-2 sm:w-auto"
      onSubmit={(e) => {
        e.preventDefault()
        const q = String(new FormData(e.currentTarget).get('q') ?? '').trim()
        onSearch(q || undefined)
      }}
    >
      <Input
        name="q"
        aria-label={placeholder}
        placeholder={placeholder}
        defaultValue={defaultValue ?? ''}
        className="min-w-0 flex-1 sm:w-64 sm:flex-none"
      />
      <Button type="submit" variant="outline">
        <Search aria-hidden /> Search
      </Button>
    </form>
  )
}

/** Label/value pairs inside a RecordCard (address, contact, owner …). */
export function DetailList({
  items,
}: {
  items: Array<[label: string, value: React.ReactNode]>
}) {
  const shown = items.filter(
    ([, v]) => v !== null && v !== undefined && v !== '',
  )
  return (
    <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
      {shown.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
