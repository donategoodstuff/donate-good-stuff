import { describe, expect, it } from 'vitest'
import { safeRedirect } from './safe-redirect'

describe('safeRedirect', () => {
  it('keeps same-site paths', () => {
    expect(safeRedirect('/admin/users?q=a')).toBe('/admin/users?q=a')
  })
  it.each([
    undefined,
    null,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'admin',
  ])('falls back for %s', (target) => {
    expect(safeRedirect(target)).toBe('/account')
  })
})
