import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { toast } from 'sonner'
import {
  FormActions,
  FormError,
  FormSection,
  SubmitButton,
  TextField,
} from '#/components/form-controls'
import { PageHeader } from '#/components/page'
import { RoleBadge } from '#/components/status-badge'
import { updatePassword, updateProfile } from '#/functions/auth'
import { useFormSubmit } from '#/hooks/use-form-submit'
import { formValues } from '#/lib/forms'

export const Route = createFileRoute('/_authed/account')({
  component: AccountPage,
})

function AccountPage() {
  const { user } = Route.useRouteContext()

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Your account"
        badge={user.role === 'ADMIN' && <RoleBadge role="ADMIN" />}
      />
      <ProfileForm user={user} />
      <PasswordForm />
    </div>
  )
}

function ProfileForm({
  user,
}: {
  user: { email: string; firstName: string | null; lastName: string | null }
}) {
  const router = useRouter()
  const saveProfile = useServerFn(updateProfile)
  const { error, pending, submit } = useFormSubmit()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = formValues(e.currentTarget)
    void submit(async () => {
      await saveProfile({ data })
      await router.invalidate()
      toast.success('Profile saved')
    })
  }

  return (
    <form method="post" onSubmit={onSubmit}>
      <FormSection title="Profile">
        <FormError message={error} />
        <TextField
          label="Email"
          name="email"
          value={user.email}
          disabled
          readOnly
          className="md:col-span-2"
        />
        <TextField
          label="First name"
          name="firstName"
          defaultValue={user.firstName ?? ''}
          required
        />
        <TextField
          label="Last name"
          name="lastName"
          defaultValue={user.lastName ?? ''}
          optional
        />
        <FormActions>
          <SubmitButton pending={pending}>Save</SubmitButton>
        </FormActions>
      </FormSection>
    </form>
  )
}

function PasswordForm() {
  const savePassword = useServerFn(updatePassword)
  const { error, pending, submit } = useFormSubmit()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = formValues(form)
    void submit(async () => {
      const result = await savePassword({ data })
      if (!result.ok) return result.error
      form.reset()
      toast.success('Password changed')
    })
  }

  return (
    <form method="post" onSubmit={onSubmit}>
      <FormSection title="Change password">
        <FormError message={error} />
        <TextField
          label="New password (8+ characters)"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <FormActions>
          <SubmitButton pending={pending}>Change password</SubmitButton>
        </FormActions>
      </FormSection>
    </form>
  )
}
