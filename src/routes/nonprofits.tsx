import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'

// Copy adapted from docs/previous/nonprofits/index.md.
export const Route = createFileRoute('/nonprofits')({
  head: () => ({ meta: [{ title: 'For nonprofits · Donate Good Stuff' }] }),
  component: NonprofitsPage,
})

function NonprofitsPage() {
  const { user } = Route.useRouteContext()
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold">
          Become part of the Donate Good Stuff network
        </h1>
        <p className="max-w-prose text-muted-foreground">
          List the items your organization needs. Donors nearby find you and
          bring them to your door, so you can focus on the work you do best.
        </p>
      </div>
      <ul className="grid max-w-prose list-disc gap-1 pl-5 text-sm">
        <li>It's free.</li>
        <li>It connects you with new donors.</li>
        <li>It brings resources in your door.</li>
      </ul>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New organization</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <p className="text-muted-foreground">
              Register your nonprofit. An admin reviews it before it appears in
              search.
            </p>
            <Button asChild className="justify-self-start">
              <Link to="/register-organization">
                Register your organization
              </Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Already registered</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <p className="text-muted-foreground">
              See your organizations and their review status.
            </p>
            <Button asChild variant="outline" className="justify-self-start">
              <Link
                to={user ? '/my-organizations' : '/login'}
                search={user ? undefined : { redirect: '/my-organizations' }}
              >
                {user ? 'My organizations' : 'Sign in'}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
