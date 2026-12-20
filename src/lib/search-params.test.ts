import { describe, expect, it } from 'vitest'
import { hasOrigin, searchParamsSchema } from './search-params'

describe('searchParamsSchema', () => {
  it('accepts a zip the router parsed as a number', () => {
    expect(searchParamsSchema.parse({ zip: 55104 }).zip).toBe('55104')
    // Leading zeros (e.g. New England zips) survive.
    expect(searchParamsSchema.parse({ zip: 2134 }).zip).toBe('02134')
  })
  it('drops an invalid zip instead of failing', () => {
    expect(searchParamsSchema.parse({ zip: 'abc' }).zip).toBeUndefined()
  })
  it('treats the "All categories" select value as no category', () => {
    expect(searchParamsSchema.parse({ cat: 'all' }).cat).toBeUndefined()
    expect(searchParamsSchema.parse({ cat: 'clothing' }).cat).toBe('clothing')
  })
  it('keeps numeric item text as a string', () => {
    expect(searchParamsSchema.parse({ q: 2020 }).q).toBe('2020')
  })
  it('knows when a search has an origin', () => {
    expect(hasOrigin({ zip: '55104' })).toBe(true)
    expect(hasOrigin({ lat: 44.9, lng: -93.1 })).toBe(true)
    expect(hasOrigin({ lat: 44.9 })).toBe(false)
  })
})
