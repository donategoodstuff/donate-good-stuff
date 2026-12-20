import { useId } from 'react'
import { Checkbox } from '#/components/ui/checkbox'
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
