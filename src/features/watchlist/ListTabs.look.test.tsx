// The watchlist's list tabs in the v3 look (OpenAlgo TV v3 Paper file, board "Watchlist / Live dark
// / Tabs" a6RI and "Watchlist / Live light / Tabs" a6S6): the tabs sit on the canvas, so each
// unshown tab fills with the v3 surface, edged in the line colour, and the shown tab takes the ring.
// Literal values for both looks; the behaviour is pinned in watchlist.test.tsx.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import type { WebList } from '~/core/watchlists/contract'
import { ThemeProvider } from '~/ui/theme'
import { tokens } from '~/ui/v3-tokens'
import { ListTabs } from './ListTabs'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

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
// its words (text), the shown tab's edge (the accent ring) and the focus ring (accent).
describe.each([
  [
    'dark',
    {
      surface: '#0a0a0a',
      raised: '#131313',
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
  })

  test('an unshown tab sits on the canvas: the surface fill, the line edge, the text words', async () => {
    await show()
    const tab = flat(screen.getByTestId('wl-tab-n50'))
    expect(tab).toMatchObject({
      backgroundColor: want.surface,
      borderColor: want.line,
      borderWidth: 2,
      borderRadius: 8,
    })
    expect(flat(screen.getByText('Nifty 50')).color).toBe(want.text)
  })

  test('the shown tab takes the accent ring at rest, and the focused tab rides the raised ground', async () => {
    await show('banks')
    expect(flat(screen.getByTestId('wl-tab-banks')).borderColor).toBe(want.accent)
    await fireEvent(screen.getByTestId('wl-tab-n50'), 'focus')
    expect(flat(screen.getByTestId('wl-tab-n50'))).toMatchObject({
      borderColor: want.accent,
      backgroundColor: want.raised,
    })
  })
})
