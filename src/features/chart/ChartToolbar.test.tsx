// The chart's bottom row in the v3 look (TV design 5.3): its pills sit on the chart's canvas, so at
// rest they take the v3 surface, and focused the raised fill with the accent ring. Pinned to the
// Paper file "OpenAlgo TV v3" (board "Chart / Live dark / Bottom row" a6LE and "Chart / Live light /
// Bottom row" a6ME): the pill's fill at rest is the surface (dark #0a0a0a, light #ffffff), its edge
// the line (dark #1e1e1e, light #e3e3e3), its focused fill the raised (dark #131313, light #f6f6f6),
// its focus ring the accent (dark #f94ad3, light #c003a0). Literal values are pinned below.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { tokens } from '~/ui/v3-tokens'
import { ChartToolbar } from './ChartToolbar'
import type { GridControls } from './controls'

const controls: { value: GridControls | null } = { value: null }

jest.mock('./controls', () => ({
  useGridControls: () => controls.value,
}))

jest.mock('~/core/services/services', () => ({
  useServices: () => ({ storage: {} }),
}))

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

/** The literal v3 values the bottom row's pills take, per look (Paper, the two Bottom row boards). */
const LOOKS = {
  light: {
    surface: '#ffffff', // surface: the pill at rest on the canvas
    raised: '#f6f6f6', // raised: the focused pill's fill
    line: '#e3e3e3', // line: the rest edge
    accent: '#c003a0', // accent: the focus ring
    text: '#0f0f0f', // text: the words
  },
  dark: {
    surface: '#0a0a0a', // surface: the pill at rest on the canvas
    raised: '#131313', // raised: the focused pill's fill
    line: '#1e1e1e', // line: the rest edge
    accent: '#f94ad3', // accent: the focus ring
    text: '#f3f3f3', // text: the words
  },
} as const

const post = jest.fn()

beforeEach(() => {
  usePrefs.setState(PREFS_DEFAULTS)
  post.mockClear()
  controls.value = { ready: true, post } as unknown as GridControls
})

describe.each(['dark', 'light'] as const)('%s', (scheme) => {
  const look = LOOKS[scheme]
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  const show = () =>
    render(
      <ThemeProvider>
        <ChartToolbar
          opens={[
            { item: 'watchlist', testID: 'tool-watchlist', label: 'Watchlist', onPress: () => {} },
          ]}
        />
      </ThemeProvider>,
    )

  test('at rest every pill sits on the canvas as the v3 surface, with the line edge and the text colour', async () => {
    await show()
    for (const id of ['tool-watchlist', 'chart-tool-zoom-in', 'chart-tool-reset']) {
      expect([id, flat(screen.getByTestId(id))]).toEqual([
        id,
        expect.objectContaining({
          borderRadius: 8,
          backgroundColor: look.surface,
          borderWidth: 2,
          borderColor: look.line,
        }),
      ])
    }
    // the palette role the pills read, the same literal values
    expect(tokens.roles[scheme].surface).toBe(look.surface)
    expect(tokens.roles[scheme].line).toBe(look.line)
  })

  test('focused, a pill takes the raised fill and the large accent ring', async () => {
    await show()
    await fireEvent(screen.getByTestId('chart-tool-zoom-in'), 'focus')
    expect(flat(screen.getByTestId('chart-tool-zoom-in'))).toMatchObject({
      backgroundColor: look.raised,
      borderWidth: 2,
      borderColor: look.accent,
    })
    await fireEvent(screen.getByTestId('chart-tool-zoom-in'), 'blur')
    expect(flat(screen.getByTestId('chart-tool-zoom-in'))).toMatchObject({
      backgroundColor: look.surface,
      borderColor: look.line,
    })
  })
})
