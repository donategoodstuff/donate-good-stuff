import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { SectionNav, sectionNavItem } from '#/components/page'
import { Button } from '#/components/ui/button'

// Admin area. UI gate only; admin server functions use `requireAdmin`.
export const Route = createFileRoute('/_authed/admin')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'ADMIN') throw redirect({ to: '/account' })
  },
  component: AdminLayout,
})

const ITEMS = [
  { to: '/admin/organizations', label: 'Organizations' },
  { to: '/admin/nominations', label: 'Nominations' },
  { to: '/admin/users', label: 'Users' },
] as const

function AdminLayout() {
  return (
    <div className="grid gap-6">
      <SectionNav label="Admin">
        <span className="mr-2 text-sm font-semibold">Admin</span>
        {ITEMS.map((item) => (
          <Button
            key={item.to}
            asChild
            variant="ghost"
            size="sm"
            className={sectionNavItem}
          >
            <Link to={item.to}>{item.label}</Link>
          </Button>
        ))}
      </SectionNav>
      <Outlet />
    </div>
  )
}
