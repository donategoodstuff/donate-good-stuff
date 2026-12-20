import { createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  AuthCard,
  FormError,
  errorMessage,
  formValues,
} from '#/components/auth-card'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { TextField } from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { requestPasswordReset } from '#/functions/auth'

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const doRequest = useServerFn(requestPasswordReset)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      await doRequest({ data: formValues(e.currentTarget) })
      setSent(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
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
          <Button type="submit" disabled={pending}>
            {pending ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}
