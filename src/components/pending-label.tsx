import { RotateCw } from 'lucide-react'

/**
 * A button label that swaps to "Searching…" with the turning circle-arrow.
 * Both labels sit in the same grid cell, so the button keeps one width and
 * nothing beside it moves.
 */
export function PendingLabel({
  pending,
  children,
  pendingText = 'Searching…',
}: {
  pending: boolean
  children: React.ReactNode
  pendingText?: string
}) {
  const cell =
    'col-start-1 row-start-1 flex items-center justify-center gap-2 transition-opacity duration-200'
  return (
    <span className="grid">
      <span
        aria-hidden={pending}
        className={pending ? `${cell} opacity-0` : cell}
      >
        {children}
      </span>
      <span
        aria-hidden={!pending}
        className={pending ? cell : `${cell} opacity-0`}
      >
        <RotateCw className={pending ? 'spin' : undefined} aria-hidden />
        {pendingText}
      </span>
    </span>
  )
}
