import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { AuthCard } from '#/components/auth-card'
import { FormError, SubmitButton, TextField } from '#/components/form-controls'
import { signIn } from '#/functions/auth'
import { useFormSubmit } from '#/hooks/use-form-submit'
import { formValues } from '#/lib/forms'
import { safeRedirect } from '#/lib/safe-redirect'

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ redirect: z.string().optional() }),
  beforeLoad: ({ context, search }) => {
    if (context.user) throw redirect({ to: safeRedirect(search.redirect) })
  },
  component: LoginPage,
})

function LoginPage() {
  const search = Route.useSearch()
  const router = useRouter()
  const doSignIn = useServerFn(signIn)
  const { error, pending, submit } = useFormSubmit()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = formValues(e.currentTarget)
    void submit(async () => {
      const result = await doSignIn({ data })
      if (!result.ok) return result.error
      await router.invalidate()
      await router.navigate({ to: safeRedirect(search.redirect) })
    })
  }

  return (
    <AuthCard
      title="Sign in"
      description="For nonprofit members and admins."
      footer={
        <div className="grid gap-1">
          <Link to="/forgot-password" className="underline">
            Forgot your password?
          </Link>
          <span>
            No account?{' '}
            <Link to="/signup" className="underline">
              Create one
            </Link>
          </span>
        </div>
      }
    >
      <form method="post" onSubmit={onSubmit} className="grid gap-4">
        <FormError message={error} />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <SubmitButton pending={pending} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
    </AuthCard>
  )
}
