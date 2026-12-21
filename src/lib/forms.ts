import type { z } from 'zod'

/** Field name → first error message, from a failed zod parse. */
export type FieldErrors = Record<string, string>

/** The banner shown above a form when one or more fields have errors. */
export const FIX_FIELDS = 'Please fix the highlighted fields.'

/** Read a <form> into a plain object of strings. */
export function formValues(form: HTMLFormElement) {
  return Object.fromEntries(
    [...new FormData(form).entries()].map(([k, v]) => [k, String(v)]),
  ) as Record<string, string>
}

/** First message per top-level field. */
export function fieldErrorsFrom(error: z.ZodError): FieldErrors {
  const errs: FieldErrors = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    errs[key] ??= issue.message
  }
  return errs
}

/** Turn a thrown server-function error (e.g. a zod error) into one line. */
export function errorMessage(err: unknown) {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message)
      if (Array.isArray(parsed) && parsed[0]?.message)
        return String(parsed[0].message)
    } catch {
      // not JSON
    }
    return err.message
  }
  return 'Something went wrong.'
}
