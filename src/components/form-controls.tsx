import { useId } from 'react'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Checkbox } from '#/components/ui/checkbox'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import { US_STATES } from '#/lib/org-schema'
import { cn } from '#/lib/utils'

/*
 * Every form in the app is built from these pieces (docs/brand.md → Forms).
 * Rules:
 * - One field = label, control, then a hint or an error under it.
 * - In a form with required fields, mark the optional ones with `optional`.
 *   Never mark required ones.
 * - The FormError banner sits at the top of the form.
 * - Submit with SubmitButton. In an AuthCard it is full width; everywhere
 *   else it sits in FormActions, left aligned, with Cancel after it.
 * - Long forms split into FormSection cards; actions go after the last card.
 */

type FieldProps = {
  label: React.ReactNode
  /** Shows a muted "(optional)" after the label. */
  optional?: boolean
  hint?: React.ReactNode
  error?: string
  className?: string
}

/** Aria props that tie a control to its hint and error. */
function describe(id: string, hint?: React.ReactNode, error?: string) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  } as const
}

function OptionalMark() {
  return <span className="font-normal text-muted-foreground">(optional)</span>
}

/**
 * Label + any control + hint/error. TextField, TextareaField and
 * SelectField use it; use it directly for a custom control.
 */
export function FieldShell({
  id,
  label,
  optional,
  hint,
  error,
  className,
  children,
}: FieldProps & { id: string; children: React.ReactNode }) {
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>
        {label}
        {optional && <OptionalMark />}
      </FieldLabel>
      {children}
      {hint && !error && (
        <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

/** Label + shadcn Input. The one text field for every form. */
export function TextField({
  label,
  name,
  optional,
  hint,
  error,
  className,
  ...props
}: FieldProps & { name: string } & Omit<
    React.ComponentProps<typeof Input>,
    'name'
  >) {
  const id = props.id ?? name
  return (
    <FieldShell
      id={id}
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      className={className}
    >
      <Input id={id} name={name} {...describe(id, hint, error)} {...props} />
    </FieldShell>
  )
}

/** Label + shadcn Textarea. */
export function TextareaField({
  label,
  name,
  optional,
  hint,
  error,
  className,
  rows = 3,
  ...props
}: FieldProps & { name: string } & Omit<
    React.ComponentProps<typeof Textarea>,
    'name'
  >) {
  const id = props.id ?? name
  return (
    <FieldShell
      id={id}
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      className={className}
    >
      <Textarea
        id={id}
        name={name}
        rows={rows}
        {...describe(id, hint, error)}
        {...props}
      />
    </FieldShell>
  )
}

/**
 * Label + shadcn Select. Radix renders a hidden native select under `name`,
 * so the value is in FormData. Option values cannot be ''.
 */
export function SelectField({
  label,
  name,
  id = name,
  options,
  defaultValue,
  optional,
  hint,
  error,
  className,
}: FieldProps & {
  name: string
  id?: string
  options: ReadonlyArray<{ value: string; label: React.ReactNode }>
  defaultValue?: string
}) {
  return (
    <FieldShell
      id={id}
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      className={className}
    >
      <Select name={name} defaultValue={defaultValue}>
        <SelectTrigger
          id={id}
          className="w-full"
          {...describe(id, hint, error)}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldShell>
  )
}

/** Value for "no state chosen" (Radix Select items cannot be ''). */
export const NO_STATE = 'none'

const STATE_OPTIONS = US_STATES.map(([value, label]) => ({ value, label }))

/**
 * US state picker. Submits the two-letter code under `name`. With
 * `optional`, offers "—", which submits NO_STATE; map it to '' on submit.
 */
export function StateField({
  name = 'state',
  defaultValue,
  optional,
  error,
  className,
}: {
  name?: string
  defaultValue?: string
  optional?: boolean
  error?: string
  className?: string
}) {
  return (
    <SelectField
      label="State"
      name={name}
      optional={optional}
      error={error}
      className={className}
      defaultValue={defaultValue || (optional ? NO_STATE : 'MN')}
      options={
        optional
          ? [{ value: NO_STATE, label: '—' }, ...STATE_OPTIONS]
          : STATE_OPTIONS
      }
    />
  )
}

/**
 * shadcn Checkbox with its label. With `name`, Radix renders a hidden native
 * input, so the value is in FormData ("on", or `value` when given).
 */
export function CheckboxField({
  label,
  className,
  ...props
}: { label: React.ReactNode; className?: string } & React.ComponentProps<
  typeof Checkbox
>) {
  const id = useId()
  return (
    <Field orientation="horizontal" className={cn('gap-2', className)}>
      <Checkbox id={id} {...props} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  )
}

/**
 * A labelled set of checkboxes (a fieldset) with one hint or error.
 * `legendHidden` keeps the legend for screen readers only, for a group
 * whose FormSection title already names it.
 */
export function CheckboxGroup({
  legend,
  legendHidden = false,
  layout = 'grid',
  optional,
  hint,
  error,
  className,
  children,
}: {
  legend: React.ReactNode
  legendHidden?: boolean
  /** grid: 2–3 columns of checkboxes. stack: one row per child. */
  layout?: 'grid' | 'stack'
  optional?: boolean
  hint?: React.ReactNode
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <FieldSet
      data-invalid={error ? true : undefined}
      className={cn('col-span-full gap-3', className)}
    >
      <FieldLegend
        variant="label"
        className={cn(
          'mb-0 flex gap-2',
          error && 'text-destructive',
          legendHidden && 'sr-only',
        )}
      >
        {legend}
        {optional && <OptionalMark />}
      </FieldLegend>
      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      <div
        className={cn(
          'grid',
          layout === 'grid' ? 'grid-cols-2 gap-3 md:grid-cols-3' : 'gap-2',
        )}
      >
        {children}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </FieldSet>
  )
}

/** A titled card holding a form or part of a long one. */
export function FormSection({
  title,
  description,
  columns = 2,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  /** Field columns from md up. */
  columns?: 1 | 2
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent
        className={cn('grid gap-4', columns === 2 && 'md:grid-cols-2')}
      >
        {children}
      </CardContent>
    </Card>
  )
}

/** Row of form buttons: submit first, then Cancel. */
export function FormActions({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'col-span-full flex flex-wrap items-center gap-2',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Submit button that disables itself and shows `pendingLabel` while busy. */
export function SubmitButton({
  pending,
  pendingLabel = 'Saving…',
  children,
  className,
}: {
  pending: boolean
  pendingLabel?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Button type="submit" disabled={pending} className={className}>
      {pending ? pendingLabel : children}
    </Button>
  )
}

/** Form-level error banner. Sits at the top of the form. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <Alert variant="destructive" className="col-span-full">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}
