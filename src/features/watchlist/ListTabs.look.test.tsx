// The watchlist's list tabs in the v3 look (OpenAlgo TV v3 Paper file, board "Watchlist / Live dark
// / Tabs" a6RI and "Watchlist / Live light / Tabs" a6S6): the tabs sit on the canvas, so each
// unshown tab fills with the v3 surface, edged in the line colour. The shown tab is the ink pill
// (review finding 3, the owner's ruling): the ink fill and bold on-ink words, with the same line
// edge as every tab at rest, so its fill stands 3:1 or more from the others and the focus moves
// its edge from the line to the accent at 3:1 or more (WCAG 2.4.13); never the accent at rest,
// which is the focus ring's alone (review finding E). Every tab's edge is the standard 3 dp ring's
// width (review finding D). Literal values for both looks; the behaviour is pinned in
// watchlist.test.tsx.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import type { WebList } from '~/core/watchlists/contract'
import { ThemeProvider } from '~/ui/theme'
import { tokens } from '~/ui/v3-tokens'
import { ListTabs } from './ListTabs'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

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

const lists: WebList[] = [
  { id: 'n50', name: 'Nifty 50', items: [] },
  { id: 'banks', name: 'Banks', items: [] },
]

const noop = () => {}

const show = (shownId: string | null = 'banks') =>
  render(
    <ThemeProvider>
      <ListTabs
        loading={false}
        lists={lists}
        shownId={shownId}
        ask={null}
        retry={false}
        onLoadingFocus={noop}
        onTabFocus={noop}
        onTabPress={noop}
        onRetryFocus={noop}
        onRetry={noop}
      />
    </ThemeProvider>,
  )

// Literal v3 values per look: the unshown tab's fill (the surface, on the canvas), its edge (line),
// its words (text), the shown tab's fill (ink, the primary) and words (on-ink), and the focus ring
// (accent).
describe.each([
  [
    'dark',
    {
      surface: '#0a0a0a',
      raised: '#131313',
      ink: '#f3f3f3',
      onInk: '#0a0a0a',
      line: '#1e1e1e',
      text: '#f3f3f3',
      accent: '#f94ad3',
    },
  ],
  [
    'light',
    {
      surface: '#ffffff',
      raised: '#f6f6f6',
      ink: '#0f0f0f',
      onInk: '#fcfcfc',
      line: '#e3e3e3',
      text: '#0f0f0f',
      accent: '#c003a0',
    },
  ],
] as const)('the list tabs, v3 %s', (scheme, want) => {
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  test('the literals are the Paper file tokens for this look', () => {
    expect(tokens[scheme].card).toBe(want.surface)
    expect(tokens[scheme].secondary).toBe(want.raised)
    expect(tokens[scheme].border).toBe(want.line)
    expect(tokens[scheme].secondaryForeground).toBe(want.text)
    expect(tokens[scheme].ring).toBe(want.accent)
    expect(tokens[scheme].primary).toBe(want.ink)
    expect(tokens[scheme].primaryForeground).toBe(want.onInk)
  })

  test('an unshown tab sits on the canvas: the surface fill, the line edge, the text words', async () => {
    await show()
    const tab = flat(screen.getByTestId('wl-tab-n50'))
    expect(tab).toMatchObject({
      backgroundColor: want.surface,
      borderColor: want.line,
      borderWidth: 3,
      borderRadius: 8,
    })
    expect(flat(screen.getByText('Nifty 50')).color).toBe(want.text)
  })

  test('the shown tab is the ink fill with bold on-ink words and the line edge at rest, never the accent; the focused tab rides the raised ground in the accent ring, the one accent outline', async () => {
    await show('banks')
    expect(flat(screen.getByTestId('wl-tab-banks'))).toMatchObject({
      backgroundColor: want.ink,
      borderColor: want.line,
      borderWidth: 3,
    })
    expect(flat(screen.getByText('Banks'))).toMatchObject({ fontWeight: '700', color: want.onInk })
    await fireEvent(screen.getByTestId('wl-tab-n50'), 'focus')
    expect(flat(screen.getByTestId('wl-tab-n50'))).toMatchObject({
      borderColor: want.accent,
      backgroundColor: want.raised,
      borderWidth: 3,
    })
    const accented = ['wl-tab-n50', 'wl-tab-banks'].filter(
      (id) => flat(screen.getByTestId(id)).borderColor === want.accent,
    )
    expect(accented).toEqual(['wl-tab-n50'])
  })

  // Review finding 3: the shown tab stands 3:1 or more in fill from an unshown tab at rest, its
  // words reach 4.5:1 on its fill, and focus moves its edge from the line to the accent at 3:1
  // or more while it keeps the ink fill.
  test('the shown tab is 3:1 or more in fill from an unshown one, its words 4.5:1 on its fill; focused, it keeps the ink and its edge goes from the line to the accent at 3:1 or more', async () => {
    await show('banks')
    const shown = flat(screen.getByTestId('wl-tab-banks'))
    const other = flat(screen.getByTestId('wl-tab-n50'))
    const fills = contrast(shown.backgroundColor as string, other.backgroundColor as string)
    const words = contrast(
      flat(screen.getByText('Banks')).color as string,
      shown.backgroundColor as string,
    )
    expect({ scheme, fills, words, apart: fills >= 3, reads: words >= 4.5 }).toEqual({
      scheme,
      fills,
      words,
      apart: true,
      reads: true,
    })
    await fireEvent(screen.getByTestId('wl-tab-banks'), 'focus')
    const focused = flat(screen.getByTestId('wl-tab-banks'))
    expect(focused).toMatchObject({
      backgroundColor: want.ink,
      borderColor: want.accent,
      borderWidth: 3,
    })
    const edge = contrast(shown.borderColor as string, focused.borderColor as string)
    expect({ scheme, edge, apart: edge >= 3 }).toEqual({ scheme, edge, apart: true })
  })
})
