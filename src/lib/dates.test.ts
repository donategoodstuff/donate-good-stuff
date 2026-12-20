import { describe, expect, it } from 'vitest'
import { endOfDay, toDateInput } from './dates'
import { isListingActive, listingInputSchema } from './listing-schema'

describe('dates (Central time)', () => {
  it('ends a winter day at 23:59:59 CST', () => {
    expect(endOfDay('2027-01-31').toISOString()).toBe(
      '2027-02-01T05:59:59.000Z',
    )
  })
  it('ends a summer day at 23:59:59 CDT', () => {
    expect(endOfDay('2027-07-04').toISOString()).toBe(
      '2027-07-05T04:59:59.000Z',
    )
  })
  it('round-trips through the date input format', () => {
    expect(toDateInput(endOfDay('2027-03-14'))).toBe('2027-03-14')
  })
})

describe('listingInputSchema', () => {
  const base = { title: 'Winter coats', categorySlugs: ['clothing'] }
  it('accepts an ongoing listing', () => {
    expect(listingInputSchema.parse(base)).toMatchObject({
      expiresOn: '',
      description: '',
    })
  })
  it('needs 1 to 5 categories', () => {
    expect(
      listingInputSchema.safeParse({ ...base, categorySlugs: [] }).success,
    ).toBe(false)
    expect(
      listingInputSchema.safeParse({
        ...base,
        categorySlugs: ['a', 'b', 'c', 'd', 'e', 'f'],
      }).success,
    ).toBe(false)
  })
  it('rejects a bad date and a zero quantity', () => {
    expect(
      listingInputSchema.safeParse({ ...base, expiresOn: '01/31/2027' })
        .success,
    ).toBe(false)
    expect(listingInputSchema.safeParse({ ...base, quantity: 0 }).success).toBe(
      false,
    )
  })
})

describe('isListingActive', () => {
  const now = new Date('2027-01-01T00:00:00Z')
  it('treats no expiry as active', () =>
    expect(isListingActive(null, now)).toBe(true))
  it('compares the expiry to now', () => {
    expect(isListingActive('2027-01-02T00:00:00Z', now)).toBe(true)
    expect(isListingActive('2026-12-31T00:00:00Z', now)).toBe(false)
  })
})
