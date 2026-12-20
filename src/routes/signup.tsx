import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  AuthCard,
  Field,
  FormError,
  errorMessage,
  formValues,
} from '#/components/auth-card'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { signUp } from '#/functions/auth'

export const Route = createFileRoute('/signup')({
  beforeLoad: ({ context }) => {
    if (context.user) throw redirect({ to: '/account' })
  },
  component: SignupPage,
})

function SignupPage() {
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
      const result = await doSignUp({ data: formValues(e.currentTarget) })
      if (!result.ok) return setError(result.error)
      if (result.needsConfirmation) return setCheckEmail(true)
      await router.invalidate()
      await router.navigate({ to: '/account' })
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
          <Link to="/login" search={{}} className="underline">
            Sign in
          </Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="grid gap-4">
        <FormError message={error} />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="First name"
            name="firstName"
            autoComplete="given-name"
            required
          />
          <Field label="Last name" name="lastName" autoComplete="family-name" />
        </div>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <Field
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
