import { createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { AuthCard } from '#/components/auth-card'
import { FormError, SubmitButton, TextField } from '#/components/form-controls'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { requestPasswordReset } from '#/functions/auth'
import { useFormSubmit } from '#/hooks/use-form-submit'
import { formValues } from '#/lib/forms'

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const doRequest = useServerFn(requestPasswordReset)
  const [sent, setSent] = useState(false)
  const { error, pending, submit } = useFormSubmit()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = formValues(e.currentTarget)
    void submit(async () => {
      await doRequest({ data })
      setSent(true)
    })
  }

  return (
    <AuthCard title="Reset your password">
      {sent ? (
        <Alert>
          <AlertDescription>
            If an account exists for that email, a reset link is on its way.
          </AlertDescription>
        </Alert>
      ) : (
        <form method="post" onSubmit={onSubmit} className="grid gap-4">
          <FormError message={error} />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <SubmitButton pending={pending} pendingLabel="Sending…">
            Send reset link
          </SubmitButton>
        </form>
      )}
    </AuthCard>
  )
}
