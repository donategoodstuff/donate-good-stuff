import {
  Link,
  createFileRoute,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { AuthCard } from '#/components/auth-card'
import { FormError } from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { acceptMemberInvite, getInvite } from '#/functions/members'
import { useFormSubmit } from '#/hooks/use-form-submit'

// Public: anyone with the link sees which org it is for. Accepting needs a
// sign-in with the invited email.
export const Route = createFileRoute('/invite/$token')({
  loader: ({ params }) => getInvite({ data: { token: params.token } }),
  head: () => ({ meta: [{ title: 'Invitation · Donate Good Stuff' }] }),
  component: InvitePage,
})

function InvitePage() {
  const invite = Route.useLoaderData()
  const { token } = Route.useParams()
  const { user } = Route.useRouteContext()
  const router = useRouter()
  const navigate = useNavigate()
  const accept = useServerFn(acceptMemberInvite)
  const { error, pending, submit } = useFormSubmit()
  const here = `/invite/${token}`

  if (invite.status === 'invalid') {
    return (
      <AuthCard title="Invite not found">
        <p className="text-sm text-muted-foreground">
          This link is not valid. Ask the organization to send a new one.
        </p>
      </AuthCard>
    )
  }
  if (invite.status === 'expired' || invite.status === 'accepted') {
    return (
      <AuthCard title={`Invite to ${invite.orgName}`}>
        <p className="text-sm text-muted-foreground">
          {invite.status === 'expired'
            ? 'This invite has expired. Ask the organization to send a new one.'
            : 'This invite was already used.'}
        </p>
      </AuthCard>
    )
  }

  function onAccept() {
    void submit(async () => {
      const r = await accept({ data: { token } })
      if (!r.ok) return r.error
      await router.invalidate()
      await navigate({ to: '/manage/$slug', params: { slug: r.value.slug } })
    })
  }

  return (
    <AuthCard
      title={`Join ${invite.orgName}`}
      description={`You were invited as ${invite.email}.`}
    >
      <div className="grid gap-4">
        <FormError message={error} />
        {user ? (
          user.email === invite.email ? (
            <Button onClick={onAccept} disabled={pending}>
              {pending ? 'Joining…' : `Join ${invite.orgName}`}
            </Button>
          ) : (
            <p className="text-sm">
              You are signed in as <strong>{user.email}</strong>. Sign out, then
              sign in as <strong>{invite.email}</strong> to accept.
            </p>
          )
        ) : (
          <div className="grid gap-2">
            <Button asChild>
              <Link to="/login" search={{ redirect: here }}>
                Sign in to accept
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/signup" search={{ redirect: here }}>
                Create an account
              </Link>
            </Button>
            <p className="text-xs text-muted-foreground">
              Use {invite.email} so the invite matches.
            </p>
          </div>
        )}
      </div>
    </AuthCard>
  )
}
