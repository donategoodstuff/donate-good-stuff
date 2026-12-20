import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { OrgProfileForm } from '#/components/org-profile-form'
import { listCauseAreas, registerOrg } from '#/functions/organizations'

export const Route = createFileRoute('/_authed/register-organization')({
  loader: () => listCauseAreas(),
  head: () => ({
    meta: [{ title: 'Register your organization · Donate Good Stuff' }],
  }),
  component: RegisterOrganizationPage,
})

function RegisterOrganizationPage() {
  const causes = Route.useLoaderData()
  const navigate = useNavigate()
  const register = useServerFn(registerOrg)

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Register your organization</h1>
        <p className="text-sm text-muted-foreground">
          It's free. Once an admin approves it, donors can find you in search.
        </p>
      </div>
      <OrgProfileForm
        causes={causes}
        submitLabel="Register organization"
        pendingLabel="Registering…"
        onSubmit={async (input) => {
          const result = await register({ data: input })
          await navigate({
            to: '/my-organizations',
            search: {
              registered: result.slug,
              nolocation: result.located ? undefined : true,
            },
          })
        }}
      />
    </div>
  )
}
