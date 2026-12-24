// Remembers the donor's last search for "Back to search" on an organization
// page. Per browser tab (sessionStorage), and never required: if storage is
// missing, the link goes to a blank search.

const LAST = 'dgs:last-search'
const OPENED = 'dgs:opened-from-search'

function read(key: string) {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, value)
  } catch {
    /* no storage: the plain link still works */
  }
}

/** The search page's URL (path + query), e.g. /search?zip=%2255418%22&q=coats. */
export const rememberSearch = (href: string) => write(LAST, href)
export const lastSearch = () => read(LAST) ?? '/search'

/** Set when a result card opens an org, so "Back" can step back in history. */
export const markOpenedFromSearch = (slug: string) => write(OPENED, slug)
export function openedFromSearch(slug: string) {
  const opened = read(OPENED) === slug
  write(OPENED, null)
  return opened
}

// Where the results were scrolled when a card was opened. The router's own
// scroll restoration skips the first page of a visit (a full page load), so
// the search page puts the scroll back itself. Kept 30 minutes, used once.
const SCROLL = 'dgs:search-scroll'
const SCROLL_TTL_MS = 30 * 60_000

export function rememberScroll(href: string, y: number, now = Date.now()) {
  write(SCROLL, JSON.stringify({ href, y, t: now }))
}

/** The saved scroll for this search URL, or null. Clears it either way once it matches. */
export function takeScroll(href: string, now = Date.now()): number | null {
  const raw = read(SCROLL)
  if (!raw) return null
  try {
    const s = JSON.parse(raw) as { href: string; y: number; t: number }
    if (s.href !== href) return null
    write(SCROLL, null)
    return now - s.t > SCROLL_TTL_MS ? null : s.y
  } catch {
    write(SCROLL, null)
    return null
  }
}
