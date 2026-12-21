// The chart's top bar in the v3 look (TV design 5.3): the bar's own layout, and the pills it holds
// in both themes. Pinned to the Paper file "OpenAlgo TV v3" (component TvTopBar, CaE4; its
// TvButton pills): the pill ground is the raised fill, the edge the line colour, the words the text
// colour, and the focus ring the accent (light #c003a0, dark #f94ad3). Literal values are pinned below.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { spacing } from '~/ui/tokens'
import { tokens } from '~/ui/v3-tokens'
import { useGridStore } from './gridStore'
import { TOP_BAR_HEIGHT, TopBar } from './TopBar'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

/** The literal v3 values the top bar's pills take, per look (Paper TvTopBar / TvButton). */
const LOOKS = {
  light: {
    surface: '#ffffff', // surface: the pill at rest on the canvas
    canvas: '#f5f5f5', // canvas: the chart screen's ground
    secondary: '#f6f6f6', // raised: the focused pill's fill
    border: '#e3e3e3', // line
    secondaryForeground: '#0f0f0f', // text
    focusRing: '#c003a0', // accent
    disabledOpacity: 0.5,
  },
  dark: {
    surface: '#0a0a0a', // surface: the pill at rest on the canvas
    canvas: '#040404', // canvas: the chart screen's ground
    secondary: '#131313', // raised: the focused pill's fill
    border: '#1e1e1e', // line
    secondaryForeground: '#f3f3f3', // text
    focusRing: '#f94ad3', // accent
    disabledOpacity: 0.5,
  },
} as const

const PANE = {
  id: 'p1',
  symbol: 'RELIANCE',
  interval: '5m',
  chartType: 'candles',
} as never

beforeEach(() => {
  usePrefs.setState(PREFS_DEFAULTS)
  useGridStore.setState({ panes: {}, order: [], active: null, asked: null, catalog: null })
})
afterEach(() => {
  useGridStore.setState({ panes: {}, order: [], active: null, asked: null, catalog: null })
})

describe.each(['light', 'dark'] as const)('%s look', (scheme) => {
  const lit = LOOKS[scheme]
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  const show = (props: Partial<Parameters<typeof TopBar>[0]> = {}) =>
    render(
      <ThemeProvider>
        <TopBar
          ready
          onSymbol={() => {}}
          onPanel={() => {}}
          onLayout={() => {}}
          onSettings={() => {}}
          {...props}
        />
      </ThemeProvider>,
    )

  test('the token values this look uses match the Paper literals', () => {
    expect(tokens.roles[scheme].raised).toBe(lit.secondary)
    expect(tokens.roles[scheme].line).toBe(lit.border)
    expect(tokens.roles[scheme].text).toBe(lit.secondaryForeground)
    expect(tokens.roles[scheme].accent).toBe(lit.focusRing)
    expect(tokens.roles[scheme].surface).toBe(lit.surface)
    expect(tokens.roles[scheme].canvas).toBe(lit.canvas)
  })

  test('the bar: 44 dp high, a row of 8 dp gaps, centred, no ground of its own', async () => {
    await show()
    expect(TOP_BAR_HEIGHT).toBe(44)
    const bar = flat(screen.getByTestId('chart-top-bar'))
    expect(bar).toMatchObject({
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    })
    expect(bar.backgroundColor).toBeUndefined()
  })

  test('at rest, an enabled pill: the surface fill on the canvas, the line edge, the text colour', async () => {
    await show()
    const layout = flat(screen.getByTestId('top-layout'))
    expect(layout).toMatchObject({
      borderRadius: 8,
      backgroundColor: lit.surface,
      borderWidth: 3,
      borderColor: lit.border,
    })
    expect(layout.opacity).toBeUndefined()
    expect(flat(screen.getByText('Layout')).color).toBe(lit.secondaryForeground)
  })

  test('the value pills (symbol, interval) take the monospace role; the others stay sans', async () => {
    useGridStore.setState({ panes: { p1: PANE }, order: ['p1'], active: 'p1' })
    await show()
    expect(flat(screen.getByText('RELIANCE')).fontFamily).toBe('monospace')
    expect(flat(screen.getByText('5m')).fontFamily).toBe('monospace')
    expect(flat(screen.getByText('candles')).fontFamily).toBeUndefined()
    expect(flat(screen.getByText('Indicators')).fontFamily).toBeUndefined()
    expect(flat(screen.getByText('Layout')).fontFamily).toBeUndefined()
    expect(flat(screen.getByText('Settings')).fontFamily).toBeUndefined()
  })

  test('the value pills dim and do nothing until the chart is ready', async () => {
    useGridStore.setState({ panes: { p1: PANE }, order: ['p1'], active: 'p1' })
    await show({ ready: false })
    expect(flat(screen.getByTestId('topbar-interval')).opacity).toBe(lit.disabledOpacity)
    expect(flat(screen.getByTestId('topbar-symbol')).opacity).toBe(lit.disabledOpacity)
    // Layout and Settings work all the time
    expect(flat(screen.getByTestId('top-layout')).opacity).toBeUndefined()
  })

  test('focused: the ring in the accent colour, 3 dp (the standard ring), and the preferred flag for the focus target', async () => {
    await show({ focus: { item: 'layout', n: 1 } })
    expect(screen.getByTestId('top-layout').props.hasTVPreferredFocus).toBe(true)
    await fireEvent(screen.getByTestId('top-layout'), 'focus')
    expect(flat(screen.getByTestId('top-layout'))).toMatchObject({
      borderWidth: 3,
      borderColor: lit.focusRing,
      backgroundColor: lit.secondary,
    })
  })
})
