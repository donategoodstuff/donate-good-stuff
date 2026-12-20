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
      expect(NEW_ROUTES.has(target)).toBe(true)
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
