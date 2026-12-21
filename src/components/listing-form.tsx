import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormError,
  SubmitButton,
  TextField,
  TextareaField,
} from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { useFormSubmit } from '#/hooks/use-form-submit'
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
  const { error, fieldErrors: fe, pending, submit } = useFormSubmit()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const qty = String(f.get('quantity') ?? '').trim()
    const input: ListingInput = {
      title: String(f.get('title') ?? ''),
      description: String(f.get('description') ?? ''),
      categorySlugs: f.getAll('categories').map(String),
      quantity: qty ? Number(qty) : undefined,
      expiresOn: String(f.get('expiresOn') ?? ''),
    }
    void submit(() => save(input), { schema: listingInputSchema, input })
  }

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      className="grid gap-4 md:grid-cols-3"
      noValidate
    >
      <FormError message={error} />
      <TextField
        label="Item needed"
        name="title"
        placeholder="e.g. Winter coats for kids"
        defaultValue={initial?.title}
        required
        error={fe.title}
        className="md:col-span-2"
      />
      <TextField
        label="Quantity"
        name="quantity"
        type="number"
        min={1}
        defaultValue={initial?.quantity ?? ''}
        optional
        error={fe.quantity}
      />
      <TextareaField
        label="Details (sizes, condition, what you can't take)"
        name="description"
        rows={2}
        defaultValue={initial?.description ?? ''}
        optional
        error={fe.description}
        className="md:col-span-3"
      />
      <CheckboxGroup legend="Categories (1 to 5)" error={fe.categorySlugs}>
        {categories.map((c) => (
          <CheckboxField
            key={c.slug}
            name="categories"
            value={c.slug}
            label={c.name}
            defaultChecked={initial?.categorySlugs.includes(c.slug)}
          />
        ))}
      </CheckboxGroup>
      <TextField
        label="Needed until"
        name="expiresOn"
        type="date"
        min={todayInput()}
        defaultValue={initial?.expiresOn ?? ''}
        optional
        hint="Leave empty for an ongoing need."
        error={fe.expiresOn}
      />
      <FormActions>
        <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </FormActions>
    </form>
  )
}
