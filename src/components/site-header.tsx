import { Link, useRouteContext, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Heart, Menu } from 'lucide-react'
import { Logo } from '#/components/logo'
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
import { SITE } from '#/lib/site'

const NAV = [
  { to: '/search', label: 'Find where to donate' },
  { to: '/how-to-donate', label: 'How to donate' },
  { to: '/nonprofits', label: 'For nonprofits' },
  { to: '/what-we-do', label: 'About' },
] as const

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
    <header className="sticky top-0 z-40 [view-transition-name:site-header] border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4">
        <Link
          to="/"
          className="flex items-center gap-3"
          aria-label="Donate Good Stuff home"
        >
          <Logo size={44} />
          <span className="hidden font-serif text-lg font-semibold tracking-tight lg:inline">
            Donate Good Stuff
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <Button
              key={item.to}
              asChild
              variant="ghost"
              size="sm"
              // TanStack Link marks the current page with data-status="active".
              className="text-[15px] font-medium text-muted-foreground data-[status=active]:bg-secondary data-[status=active]:text-secondary-foreground"
            >
              <Link to={item.to}>{item.label}</Link>
            </Button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button
            asChild
            variant="donate"
            size="sm"
            className="hidden sm:inline-flex"
          >
            <Link to="/support">
              <Heart aria-hidden /> Give
            </Link>
          </Button>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  {user.firstName ?? user.email}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/my-organizations">My organizations</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/account">Account</Link>
                </DropdownMenuItem>
                {user.role === 'ADMIN' && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                      Admin
                    </DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link to="/admin/organizations">Organizations</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/admin/nominations">Nominations</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/admin/users">Users</Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleSignOut}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
          )}

          {/* Small screens: the main nav lives in a menu. */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                className="md:hidden"
                aria-label="Menu"
              >
                <Menu />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {NAV.map((item) => (
                <DropdownMenuItem key={item.to} asChild>
                  <Link to={item.to}>{item.label}</Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/support">Support us</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a
                  href={SITE.donateUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Give now
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
