import { useId } from 'react'
import { Checkbox } from '#/components/ui/checkbox'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { US_STATES } from '#/lib/org-schema'
import { cn } from '#/lib/utils'

/** Label + shadcn Input + optional hint and error. The one text field for every form. */
export function TextField({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: {
  label: React.ReactNode
  name: string
  error?: string
  hint?: React.ReactNode
  className?: string
} & Omit<React.ComponentProps<typeof Input>, 'name'>) {
  const id = props.id ?? name
  return (
    <div className={cn('grid gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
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
    <div className={cn('flex items-center gap-2', className)}>
      <Checkbox id={id} {...props} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  )
}

/** Value for "no state chosen" (Radix Select items cannot be ''). */
export const NO_STATE = 'none'

/**
 * US state picker (shadcn Select). Submits the two-letter code under `name`.
 * With `allowNone`, offers "—", which submits NO_STATE; map it to '' on submit.
 */
export function StateSelect({
  id,
  name,
  defaultValue = 'MN',
  allowNone = false,
}: {
  id: string
  name: string
  defaultValue?: string
  allowNone?: boolean
}) {
  return (
    <Select
      name={name}
      defaultValue={defaultValue || (allowNone ? NO_STATE : 'MN')}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allowNone && <SelectItem value={NO_STATE}>—</SelectItem>}
        {US_STATES.map(([code, stateName]) => (
          <SelectItem key={code} value={code}>
            {stateName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
