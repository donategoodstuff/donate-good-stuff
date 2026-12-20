import { Link } from '@tanstack/react-router'
import { SITE } from '#/lib/site'

export function SiteFooter() {
  const link = 'hover:text-foreground'
  return (
    <footer className="mt-16 border-t">
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 text-sm text-muted-foreground md:grid-cols-3">
        <div className="grid content-start gap-1">
          <span className="font-medium text-foreground">{SITE.name}</span>
          <span>{SITE.mission}</span>
          <span>501(c)(3) · EIN {SITE.ein}</span>
        </div>
        <nav className="grid content-start gap-1" aria-label="Donors">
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
        <nav className="grid content-start gap-1" aria-label="About">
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
            Contact
          </a>
        </nav>
      </div>
    </footer>
  )
}
