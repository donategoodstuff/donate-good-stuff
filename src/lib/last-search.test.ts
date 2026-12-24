import { beforeEach, describe, expect, it } from 'vitest'
import {
  lastSearch,
  markOpenedFromSearch,
  openedFromSearch,
  rememberScroll,
  rememberSearch,
  takeScroll,
} from './last-search'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  globalThis.sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as Storage
})

describe('last search', () => {
  it('falls back to a blank search', () => {
    expect(lastSearch()).toBe('/search')
  })

  it('returns the remembered search', () => {
    rememberSearch('/search?zip=%2255418%22&q=coats')
    expect(lastSearch()).toBe('/search?zip=%2255418%22&q=coats')
  })

  it('knows an org was opened from the results, once', () => {
    markOpenedFromSearch('example-food-shelf')
    expect(openedFromSearch('other-org')).toBe(false)
    markOpenedFromSearch('example-food-shelf')
    expect(openedFromSearch('example-food-shelf')).toBe(true)
    expect(openedFromSearch('example-food-shelf')).toBe(false)
  })

  it('gives back the scroll spot once, only for the same search', () => {
    rememberScroll('/search?zip=%2255418%22', 800, 1000)
    expect(takeScroll('/search?zip=%2255101%22', 1000)).toBeNull()
    expect(takeScroll('/search?zip=%2255418%22', 2000)).toBe(800)
    expect(takeScroll('/search?zip=%2255418%22', 2000)).toBeNull()
  })

  it('forgets the scroll spot after 30 minutes', () => {
    rememberScroll('/search?zip=%2255418%22', 800, 0)
    expect(takeScroll('/search?zip=%2255418%22', 31 * 60_000)).toBeNull()
  })

  it('works when storage throws', () => {
    globalThis.sessionStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    rememberSearch('/search?zip=%2255418%22')
    expect(lastSearch()).toBe('/search')
    expect(openedFromSearch('x')).toBe(false)
  })
})
