// Guards the brand palette: every text/background pair the UI uses must meet
// WCAG 2.2 AA (4.5:1 for text, 3:1 for focus rings and large/graphic use).
// Colors are read from src/styles.css so the test follows the real tokens.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/styles.css', 'utf8')
const root = css.slice(css.indexOf(':root {'), css.indexOf('@theme inline'))
const token = (name: string) => {
  const m = root.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!m) throw new Error(`token --${name} not found or not a 6-digit hex`)
  return m[1]
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const TEXT_PAIRS: Array<[fg: string, bg: string]> = [
  ['foreground', 'background'],
  ['foreground', 'card'],
  ['foreground', 'muted'],
  ['foreground', 'secondary'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['muted-foreground', 'muted'],
  ['primary', 'background'], // links on the page
  ['primary', 'card'], // links in cards
  ['primary', 'secondary'],
  ['primary-foreground', 'primary'], // button text
  ['secondary-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['amber-foreground', 'amber'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  ['destructive-foreground', 'destructive'],
]

describe('brand palette contrast (WCAG AA)', () => {
  it.each(TEXT_PAIRS)('%s on %s ≥ 4.5:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it('focus ring ≥ 3:1 on page and cards', () => {
    expect(contrast(token('ring'), token('background'))).toBeGreaterThanOrEqual(
      3,
    )
    expect(contrast(token('ring'), token('card'))).toBeGreaterThanOrEqual(3)
  })

  it('keeps the logo green out of text: it fails 4.5:1 on cream', () => {
    // Documents why --brand is decoration-only (docs/brand.md).
    expect(contrast(token('brand'), token('background'))).toBeLessThan(4.5)
  })
})
