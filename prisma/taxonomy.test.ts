import { describe, expect, it } from 'vitest'
import { CATEGORIES, CAUSE_AREAS, slugify } from './taxonomy'

describe('taxonomy', () => {
  it('slugifies names', () => {
    expect(slugify('Health and Medical')).toBe('health-and-medical')
    expect(slugify('LGBTQ+')).toBe('lgbtq-plus')
  })
  it('has unique slugs', () => {
    for (const list of [CATEGORIES, CAUSE_AREAS]) {
      const slugs = list.map(slugify)
      expect(new Set(slugs).size).toBe(slugs.length)
    }
  })
})
