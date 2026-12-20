import { Link } from '@tanstack/react-router'
import { Logo } from '#/components/logo'
import { SITE } from '#/lib/site'

export function SiteFooter() {
  const link = 'hover:text-foreground hover:underline'
  return (
    <footer className="mt-20 border-t bg-muted/60">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 text-[15px] text-muted-foreground md:grid-cols-4">
        <div className="grid content-start gap-3 md:col-span-2">
          <div className="flex items-center gap-3">
            <Logo size={52} />
            <span className="font-serif text-lg font-semibold text-foreground">
              {SITE.name}
            </span>
          </div>
          <p className="max-w-sm">{SITE.mission}</p>
          <p className="text-sm">A 501(c)(3) nonprofit · EIN {SITE.ein}</p>
        </div>
        <nav
          className="grid content-start gap-2"
          aria-label="Donors and nonprofits"
        >
          <span className="font-medium text-foreground">Donate</span>
          <Link to="/search" className={link}>
            Find where to donate
          </Link>
          <Link to="/how-to-donate" className={link}>
            How to donate
          </Link>
          <Link to="/nominate" className={link}>
            Nominate an organization
          </Link>
          <Link to="/nonprofits" className={link}>
            For nonprofits
          </Link>
        </nav>
        <nav className="grid content-start gap-2" aria-label="About us">
          <span className="font-medium text-foreground">About</span>
          <Link to="/what-we-do" className={link}>
            What we do
          </Link>
          <Link to="/our-story" className={link}>
            Our story
          </Link>
          <Link to="/support" className={link}>
            Support our work
          </Link>
          <a href={`mailto:${SITE.contactEmail}`} className={link}>
            Contact us
          </a>
        </nav>
      </div>
    </footer>
  )
}
