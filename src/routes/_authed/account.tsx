import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  Field,
  FormError,
  errorMessage,
  formValues,
} from '#/components/auth-card'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { updatePassword, updateProfile } from '#/functions/auth'

export const Route = createFileRoute('/_authed/account')({
  component: AccountPage,
})

function AccountPage() {
  const { user } = Route.useRouteContext()
  const router = useRouter()
  const saveProfile = useServerFn(updateProfile)
  const savePassword = useServerFn(updatePassword)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  async function onProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setProfileError(null)
    try {
      await saveProfile({ data: formValues(e.currentTarget) })
      await router.invalidate()
      toast.success('Profile saved')
    } catch (err) {
      setProfileError(errorMessage(err))
    }
  }

  async function onPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPasswordError(null)
    const form = e.currentTarget
    try {
      const result = await savePassword({ data: formValues(form) })
      if (!result.ok) return setPasswordError(result.error)
      form.reset()
      toast.success('Password changed')
    } catch (err) {
      setPasswordError(errorMessage(err))
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">Your account</h1>
        {user.role === 'ADMIN' && <Badge>Admin</Badge>}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            method="post"
            onSubmit={onProfile}
            className="grid max-w-md gap-4"
          >
            <FormError message={profileError} />
            <Field
              label="Email"
              name="email"
              value={user.email}
              disabled
              readOnly
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="First name"
                name="firstName"
                defaultValue={user.firstName ?? ''}
                required
              />
              <Field
                label="Last name"
                name="lastName"
                defaultValue={user.lastName ?? ''}
              />
            </div>
            <Button type="submit" className="justify-self-start">
              Save
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            method="post"
            onSubmit={onPassword}
            className="grid max-w-md gap-4"
          >
            <FormError message={passwordError} />
            <Field
              label="New password (8+ characters)"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <Button type="submit" className="justify-self-start">
              Change password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
