import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'

/**
 * ZIP + item form that opens /search. A plain GET form, so it works before
 * the page hydrates too.
 */
export function ZipSearch({
  submitLabel = 'Search',
}: {
  submitLabel?: string
}) {
  return (
    <form
      method="get"
      action="/search"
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
      <Button type="submit" size="lg">
        {submitLabel}
      </Button>
    </form>
  )
}
