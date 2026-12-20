import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { OrgProfileForm } from '#/components/org-profile-form'
import { PageHeader } from '#/components/page'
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
      <PageHeader
        title="Register your organization"
        description="It's free. Once an admin approves it, donors can find you in search."
      />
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
