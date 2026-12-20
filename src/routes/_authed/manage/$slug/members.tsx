import { createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormError, errorMessage } from '#/components/auth-card'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  getMembers,
  inviteMember,
  removeOrgMember,
  revokeMemberInvite,
} from '#/functions/members'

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

  async function run(
    fn: () => Promise<{ ok: boolean; error?: string }>,
    done: string,
  ) {
    try {
      const r = await fn()
      if (!r.ok) return toast.error(r.error ?? 'Failed')
      toast.success(done)
      await router.invalidate()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="grid gap-6">
      {canAdminister && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invite a member</CardTitle>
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
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="w-72"
                />
              </div>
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
        <h2 className="text-lg font-medium">Members ({members.length})</h2>
        {members.map((m) => {
          const isMe = m.id === user?.id
          // The last owner can't leave or be removed (the server enforces this too).
          const lastOwner = m.role === 'OWNER' && ownerCount <= 1
          const canRemove = (canAdminister || isMe) && !lastOwner
          return (
            <Card key={m.id} className="py-3">
              <CardContent className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium">
                    {[m.firstName, m.lastName].filter(Boolean).join(' ') ||
                      m.email}
                    {isMe && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        (you)
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">{m.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={m.role === 'OWNER' ? 'default' : 'secondary'}>
                    {m.role === 'OWNER' ? 'Owner' : 'Member'}
                  </Badge>
                  {canRemove && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        run(
                          () =>
                            remove({ data: { slug: org.slug, userId: m.id } }),
                          isMe ? 'You left the organization' : 'Member removed',
                        ).then(() => {
                          if (isMe) router.navigate({ to: '/my-organizations' })
                        })
                      }
                    >
                      {isMe ? 'Leave' : 'Remove'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </section>

      {invites.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-lg font-medium">
            Waiting to accept ({invites.length})
          </h2>
          {invites.map((i) => (
            <Card key={i.id} className="py-3">
              <CardContent className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{i.email}</div>
                  <div className="text-sm text-muted-foreground">
                    Invited {new Date(i.createdAt).toLocaleDateString()} ·
                    expires {new Date(i.expiresAt).toLocaleDateString()}
                  </div>
                </div>
                {canAdminister && (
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
                )}
              </CardContent>
            </Card>
          ))}
        </section>
      )}
    </div>
  )
}
