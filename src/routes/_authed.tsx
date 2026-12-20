import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

// Layout guard for signed-in pages. This only gates the UI:
// every server function checks auth on its own (see src/server/auth.ts).
export const Route = createFileRoute('/_authed')({
  beforeLoad: ({ context, location }) => {
    if (!context.user) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
    return { user: context.user }
  },
  component: Outlet,
})
