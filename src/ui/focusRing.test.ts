// One focus ring for the whole app: the OpenAlgo TV v3 boards draw every focus ring in the look's
// accent, so the theme's default focus colour (what Focusable draws when no ringColor is passed)
// is that accent, the same colour TvButton, the search rows, the pane rings and the pane menu rows
// pass as `c.ring`. Literal values, so a palette change shows here; the grounds are read from
// v3-tokens.ts. WCAG 1.4.11's 3:1 for a focus indicator against each ground it is drawn on.
import { buildTheme } from './theme'
import { tokens } from './v3-tokens'

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number)
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

describe.each([
  ['light', '#c003a0'],
  ['dark', '#f94ad3'],
] as const)('Live %s', (scheme, accent) => {
  const theme = buildTheme(scheme)
  const roles = tokens.roles[scheme]

  test('the default focus colour is the v3 accent, the ring every control passes', () => {
    expect(theme.focus).toBe(accent)
    expect(roles.accent).toBe(accent)
    expect(theme.c.ring).toBe(accent)
    expect(theme.focus).toBe(theme.c.ring)
  })

  // Light: canvas 5.12, surface 5.58, raised 5.17, overlay 5.58. Dark: canvas 6.78, surface 6.55,
  // raised 6.15, overlay 5.93.
  test.each(['canvas', 'surface', 'raised', 'overlay'] as const)(
    'the focus ring reaches 3:1 against the %s',
    (ground) => {
      const ratio = contrast(theme.focus, roles[ground])
      expect({ scheme, ground, ratio, reaches: ratio >= 3 }).toEqual({
        scheme,
        ground,
        ratio,
        reaches: true,
      })
    },
  )
})
