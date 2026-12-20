import { cn } from '#/lib/utils'
import type { LucideIcon } from 'lucide-react'

/** Circular icon badge: the logo's circle, repeated as a motif. */
export function IconBadge({
  icon: Icon,
  tone = 'green',
  size = 'md',
}: {
  icon: LucideIcon
  tone?: 'green' | 'amber'
  size?: 'md' | 'lg'
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        tone === 'green'
          ? 'bg-secondary text-primary'
          : 'bg-amber/30 text-amber-foreground',
        size === 'md' ? 'size-11' : 'size-14',
      )}
    >
      <Icon
        className={size === 'md' ? 'size-5' : 'size-7'}
        strokeWidth={1.75}
      />
    </span>
  )
}

/** Page wrapper for text content pages. */
export function ContentPage({
  title,
  lead,
  children,
}: {
  title: string
  lead?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <article className="mx-auto grid max-w-3xl gap-10">
      <header className="grid gap-3 border-b pb-8">
        <h1 className="text-4xl font-semibold md:text-5xl">{title}</h1>
        {lead && <p className="text-xl text-muted-foreground">{lead}</p>}
      </header>
      {children}
    </article>
  )
}

export function Section({
  title,
  id,
  icon,
  children,
  className,
}: {
  title: React.ReactNode
  id?: string
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}) {
  return (
    <section id={id} className={cn('grid scroll-mt-24 gap-3', className)}>
      <div className="flex items-center gap-3">
        {icon && <IconBadge icon={icon} />}
        <h2 className="text-2xl font-semibold">{title}</h2>
      </div>
      <div className="grid gap-3">{children}</div>
    </section>
  )
}

/** Rounded content panel (cards on the warm pages). */
export function Panel({
  children,
  className,
  tone = 'card',
  id,
}: {
  children: React.ReactNode
  className?: string
  tone?: 'card' | 'green' | 'cream'
  id?: string
}) {
  return (
    <div
      id={id}
      className={cn(
        'scroll-mt-24 rounded-[calc(var(--radius)*1.75)] p-6 md:p-8',
        tone === 'card' && 'border bg-card shadow-sm',
        tone === 'green' && 'bg-secondary',
        tone === 'cream' && 'bg-muted',
        className,
      )}
    >
      {children}
    </div>
  )
}
