import { useState } from 'react'
import { FIX_FIELDS, errorMessage, fieldErrorsFrom } from '#/lib/forms'
import type { z } from 'zod'
import type { FieldErrors } from '#/lib/forms'

/**
 * Error, field-error and pending state for one form. Every form uses it, so
 * they all validate, show errors and disable the button the same way.
 *
 * `submit(action, check?)`:
 * - with `check`, validates `check.input` against `check.schema` first and
 *   shows field errors plus the FIX_FIELDS banner when it fails;
 * - runs `action`; a returned string or a thrown error shows in the banner.
 * Returns true when the action succeeded.
 */
export function useFormSubmit() {
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [pending, setPending] = useState(false)

  async function submit(
    action: () => Promise<string | void | undefined>,
    check?: { schema: z.ZodType; input: unknown },
  ): Promise<boolean> {
    setError(null)
    setFieldErrors({})
    if (check) {
      const parsed = check.schema.safeParse(check.input)
      if (!parsed.success) {
        setFieldErrors(fieldErrorsFrom(parsed.error))
        setError(FIX_FIELDS)
        return false
      }
    }
    setPending(true)
    try {
      const message = await action()
      if (message) {
        setError(message)
        return false
      }
      return true
    } catch (err) {
      setError(errorMessage(err))
      return false
    } finally {
      setPending(false)
    }
  }

  return { error, fieldErrors, pending, submit }
}
