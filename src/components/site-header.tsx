import { Link, useRouteContext, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { signOut } from '#/functions/auth'

export function SiteHeader() {
  const { user } = useRouteContext({ from: '__root__' })
  const router = useRouter()
  const doSignOut = useServerFn(signOut)

  async function handleSignOut() {
    await doSignOut()
    await router.invalidate()
    await router.navigate({ to: '/' })
  }

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-4">
        <Link to="/" className="font-semibold">
          Donate Good Stuff
        </Link>
        <nav className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <Link to="/search" activeProps={{ className: 'text-foreground' }}>
            Find where to donate
          </Link>
          <Link
            to="/how-to-donate"
            activeProps={{ className: 'text-foreground' }}
          >
            How to donate
          </Link>
          <Link to="/nonprofits" activeProps={{ className: 'text-foreground' }}>
            For nonprofits
          </Link>
          <Link to="/what-we-do" activeProps={{ className: 'text-foreground' }}>
            About
          </Link>
          <Link to="/support" activeProps={{ className: 'text-foreground' }}>
            Support us
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  {user.firstName ?? user.email}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel className="font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/account">Account</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/my-organizations">My organizations</Link>
                </DropdownMenuItem>
                {user.role === 'ADMIN' && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin/organizations">Admin: organizations</Link>
                  </DropdownMenuItem>
                )}
                {user.role === 'ADMIN' && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin/nominations">Admin: nominations</Link>
                  </DropdownMenuItem>
                )}
                {user.role === 'ADMIN' && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin/users">Admin: users</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleSignOut}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/signup">Create account</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
