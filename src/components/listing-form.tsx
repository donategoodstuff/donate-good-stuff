import { useState } from 'react'
import { FormError, errorMessage } from '#/components/auth-card'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { todayInput } from '#/lib/dates'
import { listingInputSchema } from '#/lib/listing-schema'
import type { ListingInput } from '#/lib/listing-schema'

export type ListingInitial = {
  title: string
  description: string | null
  quantity: number | null
  expiresOn: string
  categorySlugs: Array<string>
}

/** Add or edit one listing. `onSubmit` may return an error message or throw. */
export function ListingForm({
  categories,
  initial,
  submitLabel,
  onSubmit: save,
  onCancel,
}: {
  categories: Array<{ slug: string; name: string }>
  initial?: ListingInitial
  submitLabel: string
  onSubmit: (input: ListingInput) => Promise<string | void>
  onCancel?: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const f = new FormData(e.currentTarget)
    const qty = String(f.get('quantity') ?? '').trim()
    const input: ListingInput = {
      title: String(f.get('title') ?? ''),
      description: String(f.get('description') ?? ''),
      categorySlugs: f.getAll('categories').map(String),
      quantity: qty ? Number(qty) : undefined,
      expiresOn: String(f.get('expiresOn') ?? ''),
    }
    const parsed = listingInputSchema.safeParse(input)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the form.')
      return
    }
    setPending(true)
    try {
      const message = await save(input)
      if (message) setError(message)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-4" noValidate>
      <FormError message={error} />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="title">Item needed</Label>
          <Input
            id="title"
            name="title"
            placeholder="e.g. Winter coats for kids"
            defaultValue={initial?.title}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="quantity">Quantity (optional)</Label>
          <Input
            id="quantity"
            name="quantity"
            type="number"
            min={1}
            defaultValue={initial?.quantity ?? ''}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="description">
          Details (sizes, condition, what you can't take)
        </Label>
        <Textarea
          id="description"
          name="description"
          rows={2}
          defaultValue={initial?.description ?? ''}
        />
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">
          Categories (1 to 5)
        </legend>
        <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-3">
          {categories.map((c) => (
            <label key={c.slug} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="categories"
                value={c.slug}
                defaultChecked={initial?.categorySlugs.includes(c.slug)}
                className="size-4"
              />
              {c.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2 md:w-64">
        <Label htmlFor="expiresOn">Needed until (optional)</Label>
        <Input
          id="expiresOn"
          name="expiresOn"
          type="date"
          min={todayInput()}
          defaultValue={initial?.expiresOn ?? ''}
        />
        <p className="text-xs text-muted-foreground">
          Leave empty for an ongoing need.
        </p>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
