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
import { Alert, AlertDescription } from '#/components/ui/alert'
import { TextField } from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { signUp } from '#/functions/auth'
import { safeRedirect } from '#/lib/safe-redirect'

export const Route = createFileRoute('/signup')({
  validateSearch: z.object({ redirect: z.string().optional() }),
  beforeLoad: ({ context, search }) => {
    if (context.user) throw redirect({ to: safeRedirect(search.redirect) })
  },
  component: SignupPage,
})

function SignupPage() {
  const search = Route.useSearch()
  const next = safeRedirect(search.redirect)
  const router = useRouter()
  const doSignUp = useServerFn(signUp)
  const [error, setError] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      const result = await doSignUp({
        data: { ...formValues(e.currentTarget), next },
      })
      if (!result.ok) return setError(result.error)
      if (result.needsConfirmation) return setCheckEmail(true)
      await router.invalidate()
      await router.navigate({ to: next })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  if (checkEmail) {
    return (
      <AuthCard title="Check your email">
        <Alert>
          <AlertDescription>
            We sent a confirmation link. Click it to finish creating your
            account.
          </AlertDescription>
        </Alert>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Create an account"
      description="Nonprofits: create an account, then register your organization."
      footer={
        <span>
          Already have an account?{' '}
          <Link
            to="/login"
            search={{ redirect: search.redirect }}
            className="underline"
          >
            Sign in
          </Link>
        </span>
      }
    >
      <form method="post" onSubmit={onSubmit} className="grid gap-4">
        <FormError message={error} />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="First name"
            name="firstName"
            autoComplete="given-name"
            required
          />
          <TextField
            label="Last name"
            name="lastName"
            autoComplete="family-name"
          />
        </div>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <TextField
          label="Password (8+ characters)"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <Button type="submit" disabled={pending}>
          {pending ? 'Creating…' : 'Create account'}
        </Button>
      </form>
    </AuthCard>
  )
}
