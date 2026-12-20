import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'

/**
 * Small ZIP + item form that opens /search. A plain GET form, so it works
 * before the page hydrates too.
 */
export function ZipSearch() {
  return (
    <form method="get" action="/search" className="flex flex-wrap gap-2">
      <Input
        name="zip"
        inputMode="numeric"
        pattern="\d{5}"
        maxLength={5}
        placeholder="Your ZIP code"
        aria-label="Your ZIP code"
        required
        className="w-36"
      />
      <Input
        name="q"
        placeholder="What do you have? (optional)"
        aria-label="Item you want to donate"
        className="w-64"
      />
      <Button type="submit">Find where to donate</Button>
    </form>
  )
}
