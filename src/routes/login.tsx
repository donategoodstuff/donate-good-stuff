import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'
import {
  AuthCard,
  FormError,
  errorMessage,
  formValues,
} from '#/components/auth-card'
import { TextField } from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { signIn } from '#/functions/auth'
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
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      const result = await doSignIn({ data: formValues(e.currentTarget) })
      if (!result.ok) return setError(result.error)
      await router.invalidate()
      await router.navigate({ to: safeRedirect(search.redirect) })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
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
        <Button type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthCard>
  )
}
