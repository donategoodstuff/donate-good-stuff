// 301 redirects from old donategoodstuff.org (Weebly) URLs to the new routes.
// Source of old URLs: docs/previous/ (sitemap + crawl, 2026-12-20).
//
// Rules:
// 1. Exact matches in OLD_URLS.
// 2. Any other old ".html" page → "/" (the new site has no .html routes).
// 3. Blog posts (/blog/..., /animals/..., etc.) are NOT redirected yet: they
//    move with the blog in phase 2. Until then they 404.
//
// When a content page lands (What We Do, Founder, How to Donate, Support Us),
// point its entry here at the new route.

export const OLD_URLS: Record<string, string> = {
  // Home and donor search
  '/index.html': '/',
  '/donate-stuff.html': '/search',
  '/search.html': '/search',
  '/how-to-donate-good-stuff.html': '/search',
  '/featured-causes.html': '/search',

  // Nonprofits
  '/nonprofits.html': '/nonprofits',
  '/register-your-organization.html': '/register-organization',
  '/add-donation-requests.html': '/my-organizations',
  '/manage-listings.html': '/my-organizations',
  '/manage-profile.html': '/my-organizations',
  '/nominate-a-charity.html': '/nominate',

  // Accounts
  '/member-login.html': '/login',
  '/volunteer-login.html': '/login',
  '/member-registration.html': '/signup',
  '/register-member-popup.html': '/signup',
  '/register-autologin.html': '/signup',
  '/register-add-donation.html': '/signup',

  // About / support (content pages come later; home for now)
  '/what-we-do.html': '/',
  '/founder.html': '/',
  '/supportourwork.html': '/',
  '/donate.html': '/',
  '/sponsor.html': '/',
  '/volunteer.html': '/',
  '/contact.html': '/',
}

// Cause-area pages on the old site were short blog listings. Send them to search.
const CAUSE_PAGES = [
  'animals',
  'art-and-culture',
  'children-and-youth',
  'economic-independence',
  'education',
  'elderly',
  'emergency-aid',
  'environment',
  'health-and-medical',
  'homelessness',
  'human-rights',
  'human-trafficking',
  'infants-and-children',
  'international',
  'lgbt',
  'personal-care-items',
  'poverty',
  'science-and-technology',
  'violence-and-abuse',
]
for (const page of CAUSE_PAGES) OLD_URLS[`/${page}.html`] = '/search'

/** Where an old URL should go, or null when it is not an old URL. */
export function resolveOldUrl(pathname: string): string | null {
  const path = pathname.toLowerCase()
  if (path in OLD_URLS) return OLD_URLS[path]
  // Only root-level .html pages; never touch API or asset paths.
  if (/^\/[^/]+\.html$/.test(path)) return '/'
  return null
}
