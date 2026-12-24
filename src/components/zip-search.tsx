import { useNavigate, useRouterState } from '@tanstack/react-router'
import { PendingLabel } from '#/components/pending-label'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'

/**
 * ZIP + item form that opens /search. A plain GET form, so it works before
 * the page hydrates too. Once hydrated it navigates in the app, so the button
 * shows a spinner and the results land with their motion.
 */
export function ZipSearch({
  submitLabel = 'Search',
}: {
  submitLabel?: string
}) {
  const navigate = useNavigate()
  const searching = useRouterState({
    select: (s) => s.isLoading && s.location.pathname === '/search',
  })

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const zip = String(f.get('zip') ?? '').trim()
    const q = String(f.get('q') ?? '').trim() || undefined
    void navigate({ to: '/search', search: { zip, q } })
  }

  return (
    <form
      method="get"
      action="/search"
      onSubmit={onSubmit}
      className="flex flex-col gap-2 rounded-[calc(var(--radius)*2)] bg-card p-2 shadow-sm ring-1 ring-border sm:flex-row sm:items-center"
    >
      <Input
        name="zip"
        inputMode="numeric"
        pattern="\d{5}"
        maxLength={5}
        placeholder="Your ZIP code"
        aria-label="Your ZIP code"
        required
        className="h-12 rounded-full border-0 bg-transparent text-base shadow-none sm:w-40"
      />
      <span className="hidden h-8 w-px bg-border sm:block" aria-hidden />
      <Input
        name="q"
        placeholder="What do you have? (optional)"
        aria-label="Item you want to donate"
        className="h-12 flex-1 rounded-full border-0 bg-transparent text-base shadow-none"
      />
      <Button type="submit" size="lg" disabled={searching}>
        <PendingLabel pending={searching}>{submitLabel}</PendingLabel>
      </Button>
    </form>
  )
}
