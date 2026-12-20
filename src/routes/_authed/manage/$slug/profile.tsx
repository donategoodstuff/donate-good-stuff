import { createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { toast } from 'sonner'
import { OrgProfileForm } from '#/components/org-profile-form'
import { updateOrgProfile } from '#/functions/manage'
import { listCauseAreas } from '#/functions/organizations'

export const Route = createFileRoute('/_authed/manage/$slug/profile')({
  loader: () => listCauseAreas(),
  component: ManageProfilePage,
})

const layout = getRouteApi('/_authed/manage/$slug')

function ManageProfilePage() {
  const org = layout.useLoaderData()
  const causes = Route.useLoaderData()
  const router = useRouter()
  const save = useServerFn(updateOrgProfile)

  return (
    <OrgProfileForm
      // Re-mount after a save so the form shows what the server stored.
      key={JSON.stringify([org.name, org.zip, org.hours, org.causeSlugs])}
      causes={causes}
      initial={{
        name: org.name,
        ein: org.ein,
        mission: org.mission,
        website: org.website ?? '',
        email: org.email,
        phone: org.phone,
        address: org.address,
        city: org.city,
        state: org.state,
        zip: org.zip,
        byAppointment: org.byAppointment,
        mailIn: org.mailIn,
        pickup: org.pickup,
        causeSlugs: org.causeSlugs,
        hours: org.hours,
      }}
      submitLabel="Save profile"
      pendingLabel="Saving…"
      onSubmit={async (profile) => {
        const r = await save({ data: { slug: org.slug, profile } })
        if (!r.ok) return r.error
        toast.success(
          r.value.located === false
            ? 'Saved. We could not place the new ZIP code on the map yet.'
            : 'Profile saved',
        )
        await router.invalidate()
      }}
    />
  )
}
