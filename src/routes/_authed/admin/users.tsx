import {
  Link,
  createFileRoute,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { toast } from 'sonner'
import { z } from 'zod'
import { errorMessage } from '#/components/auth-card'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { Input } from '#/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { listUsers, setUserRole, setUserStatus } from '#/functions/admin-users'

const searchSchema = z.object({
  q: z.string().optional(),
  page: z.number().int().min(1).optional(),
})

export const Route = createFileRoute('/_authed/admin/users')({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ q: search.q, page: search.page ?? 1 }),
  loader: ({ deps }) => listUsers({ data: deps }),
  component: AdminUsersPage,
})

function AdminUsersPage() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()
  const { user: me } = Route.useRouteContext()
  const navigate = useNavigate({ from: Route.fullPath })
  const router = useRouter()
  const changeStatus = useServerFn(setUserStatus)
  const changeRole = useServerFn(setUserRole)

  async function run(
    action: () => Promise<{ ok: boolean; error?: string }>,
    done: string,
  ) {
    try {
      const result = await action()
      if (!result.ok) return toast.error(result.error ?? 'Failed')
      toast.success(done)
      await router.invalidate()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Users</h1>
          <p className="text-sm text-muted-foreground">{data.total} total</p>
        </div>
        <form
          method="get"
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const q = String(
              new FormData(e.currentTarget).get('q') ?? '',
            ).trim()
            navigate({ search: { q: q || undefined, page: undefined } })
          }}
        >
          <Input
            name="q"
            placeholder="Search name or email"
            defaultValue={search.q ?? ''}
            className="w-64"
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Orgs</TableHead>
            <TableHead>Joined</TableHead>
            <TableHead className="w-0" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.users.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={7}
                className="text-center text-muted-foreground"
              >
                No users found.
              </TableCell>
            </TableRow>
          )}
          {data.users.map((u) => {
            const isMe = u.id === me.id
            return (
              <TableRow key={u.id}>
                <TableCell>
                  {[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}
                  {isMe && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      (you)
                    </span>
                  )}
                </TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>
                  <Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>
                    {u.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={u.status === 'ACTIVE' ? 'outline' : 'destructive'}
                  >
                    {u.status}
                  </Badge>
                </TableCell>
                <TableCell>{u.orgCount}</TableCell>
                <TableCell>
                  {new Date(u.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isMe}
                        aria-label={`Actions for ${u.email}`}
                      >
                        …
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {u.role === 'ADMIN' ? (
                        <DropdownMenuItem
                          onSelect={() =>
                            run(
                              () =>
                                changeRole({
                                  data: { userId: u.id, role: 'USER' },
                                }),
                              'Admin removed',
                            )
                          }
                        >
                          Remove admin
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onSelect={() =>
                            run(
                              () =>
                                changeRole({
                                  data: { userId: u.id, role: 'ADMIN' },
                                }),
                              'Made admin',
                            )
                          }
                        >
                          Make admin
                        </DropdownMenuItem>
                      )}
                      {u.status === 'ACTIVE' ? (
                        <DropdownMenuItem
                          className="text-destructive"
                          onSelect={() =>
                            run(
                              () =>
                                changeStatus({
                                  data: { userId: u.id, status: 'DISABLED' },
                                }),
                              'User disabled',
                            )
                          }
                        >
                          Disable user
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onSelect={() =>
                            run(
                              () =>
                                changeStatus({
                                  data: { userId: u.id, status: 'ACTIVE' },
                                }),
                              'User enabled',
                            )
                          }
                        >
                          Enable user
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      {data.pageCount > 1 && (
        <nav className="flex items-center gap-2 text-sm" aria-label="Pages">
          <PageButton
            label="Previous"
            page={data.page - 1}
            enabled={data.page > 1}
            search={search}
          />
          <span>
            Page {data.page} of {data.pageCount}
          </span>
          <PageButton
            label="Next"
            page={data.page + 1}
            enabled={data.page < data.pageCount}
            search={search}
          />
        </nav>
      )}
    </div>
  )
}

/**
 * A link styled as a button. At the first or last page it is a real disabled
 * button: `disabled` has no effect on a link (`Button asChild` + `Link`).
 */
function PageButton({
  label,
  page,
  enabled,
  search,
}: {
  label: string
  page: number
  enabled: boolean
  search: z.infer<typeof searchSchema>
}) {
  if (!enabled) {
    return (
      <Button variant="outline" size="sm" disabled>
        {label}
      </Button>
    )
  }
  return (
    <Button asChild variant="outline" size="sm">
      <Link from={Route.fullPath} search={{ ...search, page }}>
        {label}
      </Link>
    </Button>
  )
}
