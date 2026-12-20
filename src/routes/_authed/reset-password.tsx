import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  AuthCard,
  FormError,
  errorMessage,
  formValues,
} from '#/components/auth-card'
import { TextField } from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { updatePassword } from '#/functions/auth'

// Reached from the password-reset email via /auth/callback, which signs the
// user in with a recovery session first.
export const Route = createFileRoute('/_authed/reset-password')({
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const router = useRouter()
  const save = useServerFn(updatePassword)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    try {
      const result = await save({ data: formValues(e.currentTarget) })
      if (!result.ok) return setError(result.error)
      toast.success('Password changed')
      await router.navigate({ to: '/account' })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <AuthCard title="Choose a new password">
      <form method="post" onSubmit={onSubmit} className="grid gap-4">
        <FormError message={error} />
        <TextField
          label="New password (8+ characters)"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <Button type="submit">Save password</Button>
      </form>
    </AuthCard>
  )
}
