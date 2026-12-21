// The option chain's expiry row (OpenAlgo TV v3, fileId 01MAAQMNPXNTXFDDQC797EG2Q9, Option chain
// board: Expiries and its loading frames, on Live light and Live dark). The colours and sizes below
// are the literal values read from the Paper file, not imports from the tokens, so a token change
// that moves them is caught here.
import { render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { ExpiryRow } from './ExpiryRow'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

beforeEach(() => usePrefs.setState(PREFS_DEFAULTS))

const PAPER = {
  light: { pressed: '#ebebeb', accent: '#c003a0', line: '#e3e3e3' },
  dark: { pressed: '#242424', accent: '#f94ad3', line: '#1e1e1e' },
} as const

const EXPIRIES = ['02-DEC-26', '09-DEC-26', '30-DEC-26']

describe.each(['light', 'dark'] as const)('Live %s', (scheme) => {
  const paper = PAPER[scheme]
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  const show = async (props: { loading: boolean; shown: string | null }) =>
    await render(
      <ThemeProvider>
        <ExpiryRow expiries={EXPIRIES} onFocus={() => {}} onPress={() => {}} {...props} />
      </ThemeProvider>,
    )

  test('the row is 56 high, and its pills sit 12 apart', async () => {
    await show({ loading: false, shown: '02-DEC-26' })
    expect(flat(screen.getByTestId('oc-expiries'))).toMatchObject({ height: 56 })
    const content = StyleSheet.flatten(
      screen.getByTestId('oc-expiry-scroll').props.contentContainerStyle as never,
    )
    expect(content).toMatchObject({ gap: 12, alignItems: 'center' })
  })

  test('the loading frames: 48 high, 160 wide at least, radius 8, the pressed fill', async () => {
    await show({ loading: true, shown: null })
    for (const i of [0, 1, 2, 3]) {
      expect(flat(screen.getByTestId(`oc-expiry-frame-${i}`))).toMatchObject({
        height: 48,
        minWidth: 160,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'transparent',
        backgroundColor: paper.pressed,
      })
    }
  })

  test('the shown expiry keeps the accent edge; the others keep the line edge', async () => {
    await show({ loading: false, shown: '02-DEC-26' })
    expect(flat(screen.getByTestId('oc-expiry-02DEC26')).borderColor).toBe(paper.accent)
    expect(flat(screen.getByTestId('oc-expiry-09DEC26')).borderColor).toBe(paper.line)
  })
})
