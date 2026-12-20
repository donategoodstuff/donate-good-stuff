import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'

// Admin area. UI gate only; admin server functions use `requireAdmin`.
export const Route = createFileRoute('/_authed/admin')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'ADMIN') throw redirect({ to: '/account' })
  },
  component: AdminLayout,
})

function AdminLayout() {
  return (
    <div className="grid gap-6">
      <nav className="flex gap-4 border-b pb-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Admin</span>
        <Link
          to="/admin/users"
          activeProps={{ className: 'text-foreground underline' }}
        >
          Users
        </Link>
        <Link
          to="/admin/organizations"
          activeProps={{ className: 'text-foreground underline' }}
        >
          Organizations
        </Link>
        <Link
          to="/admin/nominations"
          activeProps={{ className: 'text-foreground underline' }}
        >
          Nominations
        </Link>
      </nav>
      <Outlet />
    </div>
  )
}
