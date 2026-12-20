import { createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormError, errorMessage } from '#/components/auth-card'
import { TextField } from '#/components/form-controls'
import { RecordCard, SectionTitle } from '#/components/page'
import { RoleBadge } from '#/components/status-badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import {
  getMembers,
  inviteMember,
  removeOrgMember,
  revokeMemberInvite,
} from '#/functions/members'
import { useAction } from '#/hooks/use-action'

export const Route = createFileRoute('/_authed/manage/$slug/members')({
  loader: ({ params }) => getMembers({ data: { slug: params.slug } }),
  component: MembersPage,
})

const layout = getRouteApi('/_authed/manage/$slug')
const root = getRouteApi('__root__')

function MembersPage() {
  const org = layout.useLoaderData()
  const { user } = root.useRouteContext()
  const { members, invites, canAdminister } = Route.useLoaderData()
  const ownerCount = members.filter((m) => m.role === 'OWNER').length
  const router = useRouter()
  const invite = useServerFn(inviteMember)
  const revoke = useServerFn(revokeMemberInvite)
  const remove = useServerFn(removeOrgMember)
  const [error, setError] = useState<string | null>(null)
  const [link, setLink] = useState<{ email: string; url: string } | null>(null)
  const [pending, setPending] = useState(false)
  const run = useAction()

  async function onInvite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLink(null)
    const form = e.currentTarget
    const email = String(new FormData(form).get('email') ?? '')
    setPending(true)
    try {
      const r = await invite({ data: { slug: org.slug, email } })
      if (!r.ok) return setError(r.error)
      setLink(r.value)
      form.reset()
      await router.invalidate()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="grid gap-6">
      {canAdminister && (
        <Card>
          <CardHeader>
            <CardTitle>Invite a member</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <p className="text-sm text-muted-foreground">
              Members can add and edit listings and the profile. They must sign
              in with the email you invite.
            </p>
            <form
              method="post"
              onSubmit={onInvite}
              className="flex flex-wrap items-end gap-2"
            >
              <TextField
                label="Email"
                name="email"
                type="email"
                required
                className="w-72"
              />
              <Button type="submit" disabled={pending}>
                {pending ? 'Creating…' : 'Create invite link'}
              </Button>
            </form>
            <FormError message={error} />
            {link && (
              <div className="grid gap-2 rounded-md border p-3 text-sm">
                <p>
                  Send this link to <strong>{link.email}</strong>. It works for
                  14 days. Copy it now: it is not shown again.
                </p>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={link.url}
                    onFocus={(e) => e.target.select()}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      await navigator.clipboard.writeText(link.url)
                      toast.success('Link copied')
                    }}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <section className="grid gap-3">
        <SectionTitle count={members.length}>Members</SectionTitle>
        {members.map((m) => {
          const isMe = m.id === user?.id
          // The last owner can't leave or be removed (the server enforces this too).
          const lastOwner = m.role === 'OWNER' && ownerCount <= 1
          const canRemove = (canAdminister || isMe) && !lastOwner
          return (
            <RecordCard
              key={m.id}
              title={
                <>
                  {[m.firstName, m.lastName].filter(Boolean).join(' ') ||
                    m.email}
                  {isMe && (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      (you)
                    </span>
                  )}
                </>
              }
              meta={m.email}
              aside={<RoleBadge role={m.role} />}
              actions={
                canRemove && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      const ok = await run(
                        () =>
                          remove({ data: { slug: org.slug, userId: m.id } }),
                        isMe ? 'You left the organization' : 'Member removed',
                      )
                      if (ok && isMe)
                        router.navigate({ to: '/my-organizations' })
                    }}
                  >
                    {isMe ? 'Leave' : 'Remove'}
                  </Button>
                )
              }
            />
          )
        })}
      </section>

      {invites.length > 0 && (
        <section className="grid gap-3">
          <SectionTitle count={invites.length}>Waiting to accept</SectionTitle>
          {invites.map((i) => (
            <RecordCard
              key={i.id}
              title={i.email}
              meta={`Invited ${new Date(i.createdAt).toLocaleDateString()} · expires ${new Date(i.expiresAt).toLocaleDateString()}`}
              actions={
                canAdminister && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      run(
                        () => revoke({ data: { inviteId: i.id } }),
                        'Invite cancelled',
                      )
                    }
                  >
                    Cancel invite
                  </Button>
                )
              }
            />
          ))}
        </section>
      )}
    </div>
  )
}
