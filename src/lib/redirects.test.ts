import { describe, expect, it } from 'vitest'
import { OLD_URLS, resolveOldUrl } from './redirects'

const NEW_ROUTES = new Set([
  '/',
  '/search',
  '/nonprofits',
  '/register-organization',
  '/my-organizations',
  '/nominate',
  '/login',
  '/signup',
  '/what-we-do',
  '/our-story',
  '/how-to-donate',
  '/support',
])

describe('resolveOldUrl', () => {
  it('maps the main old pages', () => {
    expect(resolveOldUrl('/donate-stuff.html')).toBe('/search')
    expect(resolveOldUrl('/nonprofits.html')).toBe('/nonprofits')
    expect(resolveOldUrl('/register-your-organization.html')).toBe(
      '/register-organization',
    )
    expect(resolveOldUrl('/nominate-a-charity.html')).toBe('/nominate')
    expect(resolveOldUrl('/animals.html')).toBe('/search')
  })
  it('maps the old about and support pages to the new content pages', () => {
    expect(resolveOldUrl('/what-we-do.html')).toBe('/what-we-do')
    expect(resolveOldUrl('/founder.html')).toBe('/our-story')
    expect(resolveOldUrl('/how-to-donate-good-stuff.html')).toBe(
      '/how-to-donate',
    )
    expect(resolveOldUrl('/sponsor.html')).toBe('/support#sponsor')
  })
  it('is case-insensitive', () => {
    expect(resolveOldUrl('/Donate-Stuff.HTML')).toBe('/search')
  })
  it('sends other old .html pages home', () => {
    expect(resolveOldUrl('/cookie-fun-5k---2016.html')).toBe('/')
  })
  it('leaves new routes, blog posts, and nested paths alone', () => {
    for (const p of [
      '/',
      '/search',
      '/orgs/x',
      '/blog/play-santa',
      '/_serverFn/abc',
      '/a/b.html',
    ]) {
      expect(resolveOldUrl(p)).toBeNull()
    }
  })
  it('only points at routes that exist', () => {
    for (const target of Object.values(OLD_URLS)) {
      expect(NEW_ROUTES.has(target.split('#')[0])).toBe(true)
    }
  })
  it('covers the old main-menu pages', () => {
    const roots = [
      '/donate-stuff.html',
      '/nonprofits.html',
      '/supportourwork.html',
      '/donate.html',
      '/sponsor.html',
      '/volunteer.html',
      '/events.html',
      '/blog.html',
    ]
    for (const r of roots) expect(resolveOldUrl(r)).not.toBeNull()
  })
})
