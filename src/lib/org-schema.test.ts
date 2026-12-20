import { describe, expect, it } from 'vitest'
import {
  hoursSchema,
  nextStatus,
  normalizeEin,
  normalizeWebsite,
  organizationInputSchema,
  slugifyName,
} from './org-schema'
import type { OrganizationInput } from './org-schema'

const valid: OrganizationInput = {
  name: 'Example Food Shelf',
  ein: '123456789',
  mission: 'We feed our neighbors every week.',
  website: 'example.org',
  email: 'Hello@Example.org',
  phone: '(651) 555-0100',
  address: '10 E 4th St',
  city: 'Saint Paul',
  state: 'MN',
  zip: '55101',
  byAppointment: false,
  mailIn: false,
  pickup: true,
  causeSlugs: ['poverty'],
  hours: [{ dayOfWeek: 1, opensAt: '09:00', closesAt: '17:00' }],
}

describe('organizationInputSchema', () => {
  it('normalizes EIN, website, and email', () => {
    const out = organizationInputSchema.parse(valid)
    expect(out.ein).toBe('12-3456789')
    expect(out.website).toBe('https://example.org')
    expect(out.email).toBe('hello@example.org')
  })
  it('allows an empty website', () => {
    expect(
      organizationInputSchema.parse({ ...valid, website: '' }).website,
    ).toBe('')
  })
  it.each([
    ['ein', '1234'],
    ['zip', '5510'],
    ['state', 'XX'],
    ['email', 'not-an-email'],
    ['mission', 'short'],
  ])('rejects a bad %s', (field, value) => {
    const r = organizationInputSchema.safeParse({ ...valid, [field]: value })
    expect(r.success).toBe(false)
    if (!r.success) expect(r.error.issues[0].path[0]).toBe(field)
  })
})

describe('hoursSchema', () => {
  it('rejects closing before opening', () => {
    expect(
      hoursSchema.safeParse([
        { dayOfWeek: 1, opensAt: '17:00', closesAt: '09:00' },
      ]).success,
    ).toBe(false)
  })
  it('rejects the same day twice', () => {
    const h = { dayOfWeek: 2, opensAt: '09:00', closesAt: '10:00' }
    expect(hoursSchema.safeParse([h, h]).success).toBe(false)
  })
})

describe('helpers', () => {
  it('normalizes EINs', () => {
    expect(normalizeEin('12-3456789')).toBe('12-3456789')
    expect(normalizeEin('12 345 6789')).toBe('12-3456789')
    expect(normalizeEin('123')).toBeNull()
  })
  it('keeps an existing scheme', () => {
    expect(normalizeWebsite('http://x.org')).toBe('http://x.org')
  })
  it('slugifies names', () => {
    expect(slugifyName('St. Paul Food Shelf!')).toBe('st-paul-food-shelf')
    expect(slugifyName('Arts & Crafts Café')).toBe('arts-and-crafts-cafe')
    expect(slugifyName('!!!')).toBe('organization')
  })
})

describe('status transitions', () => {
  it('allows the review flow', () => {
    expect(nextStatus('PENDING', 'approve')).toBe('APPROVED')
    expect(nextStatus('PENDING', 'reject')).toBe('REJECTED')
    expect(nextStatus('APPROVED', 'suspend')).toBe('SUSPENDED')
    expect(nextStatus('SUSPENDED', 'reinstate')).toBe('APPROVED')
    expect(nextStatus('REJECTED', 'approve')).toBe('APPROVED')
  })
  it('blocks the rest', () => {
    expect(nextStatus('PENDING', 'suspend')).toBeNull()
    expect(nextStatus('APPROVED', 'approve')).toBeNull()
    expect(nextStatus('SUSPENDED', 'reject')).toBeNull()
  })
})
