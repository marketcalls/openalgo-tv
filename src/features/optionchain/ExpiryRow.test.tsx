// The option chain's expiry row (OpenAlgo TV v3, fileId 01MAAQMNPXNTXFDDQC797EG2Q9, Option chain
// board: Expiries and its loading frames, on Live light and Live dark). The colours below are the
// literal values read from the Paper file, not imports from the tokens, so a token change that
// moves them is caught here. The heights are the app's: the board is drawn at about twice the
// app's 960 x 540 dp, so its 56 dp row and 48 dp frames are not copied (review finding F on the
// v3 restyle: a 56 dp row put the stack at 496 dp of the 486, and the hint in the safe area).
import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { CONTENT } from '~/ui/tv/box'
import { ExpiryRow } from './ExpiryRow'
import { CHAIN_ROWS } from './layout'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

beforeEach(() => usePrefs.setState(PREFS_DEFAULTS))

const PAPER = {
  light: { pressed: '#ebebeb', accent: '#c003a0', line: '#e3e3e3', edge: '#808080' },
  dark: { pressed: '#242424', accent: '#f94ad3', line: '#1e1e1e', edge: '#636363' },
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

  test('the row is the dense pill high (36 dp), and its pills sit 12 apart', async () => {
    await show({ loading: false, shown: '02-DEC-26' })
    expect(flat(screen.getByTestId('oc-expiries'))).toMatchObject({ height: 36 })
    const content = StyleSheet.flatten(
      screen.getByTestId('oc-expiry-scroll').props.contentContainerStyle as never,
    )
    expect(content).toMatchObject({ gap: 12, alignItems: 'center' })
  })

  // Review finding F: the row's own height is what layout.ts budgets for it, every pill and every
  // loading frame stands within it, and the screen's stack with the row as drawn fits the 486 dp
  // content box, so the hint line stays out of the bottom safe area.
  test.each([
    ['its pills', false],
    ['its loading frames', true],
  ] as const)(
    "the row's height is the layout's budget, %s stand within it, and the screen's stack fits 486 dp",
    async (_, loading) => {
      await show({ loading, shown: loading ? null : '02-DEC-26' })
      const row = Number(flat(screen.getByTestId('oc-expiries')).height)
      expect(row).toBe(CHAIN_ROWS.expiries)
      const inside = loading
        ? [0, 1, 2, 3].map((i) => `oc-expiry-frame-${i}`)
        : ['oc-expiry-02DEC26', 'oc-expiry-09DEC26', 'oc-expiry-30DEC26']
      for (const id of inside) {
        const height = Number(flat(screen.getByTestId(id)).height)
        expect({ id, within: height > 0 && height <= row }).toEqual({ id, within: true })
      }
      // the header, the expiry row as drawn, the column head, the ladder, the footer and the hint,
      // a gap between each two
      const { header, head, ladder, footer, hint, gap } = CHAIN_ROWS
      const stack = header + row + head + ladder + footer + hint + 5 * gap
      expect(CONTENT.height).toBe(486)
      expect(stack).toBeLessThanOrEqual(CONTENT.height)
    },
  )

  test('the loading frames: the dense pill high (36 dp), 160 wide at least, radius 8, the pressed fill', async () => {
    await show({ loading: true, shown: null })
    for (const i of [0, 1, 2, 3]) {
      expect(flat(screen.getByTestId(`oc-expiry-frame-${i}`))).toMatchObject({
        height: 36,
        minWidth: 160,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'transparent',
        backgroundColor: paper.pressed,
      })
    }
  })

  // Review finding E on the v3 restyle: the accent is the focus ring's alone. The shown expiry is
  // the Paper TvButton's selected tone (the pressed fill, the neutral edge, bolder words), so it
  // never looks focused, and with the focus on another expiry there is one accent outline.
  test('the shown expiry is the pressed fill with the neutral edge, never the accent; the others keep the line edge', async () => {
    await show({ loading: false, shown: '02-DEC-26' })
    const shown = flat(screen.getByTestId('oc-expiry-02DEC26'))
    expect(shown).toMatchObject({ backgroundColor: paper.pressed, borderColor: paper.edge })
    expect(shown.borderColor).not.toBe(paper.accent)
    expect(flat(screen.getByTestId('oc-expiry-09DEC26')).borderColor).toBe(paper.line)
    await fireEvent(screen.getByTestId('oc-expiry-09DEC26'), 'focus')
    const accented = ['oc-expiry-02DEC26', 'oc-expiry-09DEC26', 'oc-expiry-30DEC26'].filter(
      (id) => flat(screen.getByTestId(id)).borderColor === paper.accent,
    )
    expect(accented).toEqual(['oc-expiry-09DEC26'])
  })
})
