import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { toast } from 'sonner'
import { AuthCard } from '#/components/auth-card'
import { FormError, SubmitButton, TextField } from '#/components/form-controls'
import { updatePassword } from '#/functions/auth'
import { useFormSubmit } from '#/hooks/use-form-submit'
import { formValues } from '#/lib/forms'

// Reached from the password-reset email via /auth/callback, which signs the
// user in with a recovery session first.
export const Route = createFileRoute('/_authed/reset-password')({
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const router = useRouter()
  const save = useServerFn(updatePassword)
  const { error, pending, submit } = useFormSubmit()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = formValues(e.currentTarget)
    void submit(async () => {
      const result = await save({ data })
      if (!result.ok) return result.error
      toast.success('Password changed')
      await router.navigate({ to: '/account' })
    })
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
        <SubmitButton pending={pending}>Save password</SubmitButton>
      </form>
    </AuthCard>
  )
}
