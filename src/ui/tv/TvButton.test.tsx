// A button on the TV (design 5.0, "beautiful, and even kids can handle it"): before it has the
// focus it already looks like something to press, a rounded pill with a soft fill and edge from
// the theme, its words readable in light and dark; focused, the large ring and the gentle grow.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Animated, StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '../theme'
import { densePill, focus, spacing, type } from '../tokens'
import { outline, tokens } from '../v3-tokens'
import { TvButton } from './TvButton'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

beforeEach(() => usePrefs.setState(PREFS_DEFAULTS))
afterEach(() => jest.restoreAllMocks())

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
/** A grey: red, green and blue the same, no hue of the accent in it. */
const neutral = (hex: string) =>
  hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7)

/** What sets a pill's size: its edge, its height and its padding (the grow is a transform). */
const SIZE_KEYS = [
  'borderWidth',
  'height',
  'minHeight',
  'width',
  'minWidth',
  'padding',
  'paddingHorizontal',
  'paddingVertical',
] as const
const sizeOf = (s: Record<string, unknown>) => Object.fromEntries(SIZE_KEYS.map((k) => [k, s[k]]))

describe.each(['dark', 'light'] as const)('%s', (scheme) => {
  const c = tokens[scheme]
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))
  const show = () =>
    render(
      <ThemeProvider>
        <TvButton testID="b" label="Zoom in" onPress={() => {}} />
      </ThemeProvider>,
    )

  test('at rest: a rounded pill with a soft fill and edge, its words readable', async () => {
    await show()
    const pill = flat(screen.getByTestId('b'))
    expect(pill).toMatchObject({
      borderRadius: 8,
      backgroundColor: c.secondary,
      borderWidth: 3,
      borderColor: c.border,
    })
    expect(pill.transform).toEqual([{ scale: 1 }])
    const text = flat(screen.getByText('Zoom in'))
    expect(text.color).toBe(c.secondaryForeground)
    expect(text.fontWeight).toBe('500')
    // the words on the fill read from 3 m (WCAG AA for body text is 4.5)
    expect(contrast(text.color as string, c.secondary)).toBeGreaterThan(7)
  })

  test('focused: the large ring in the focus colour and the gentle grow to 1.05 over 150 ms', async () => {
    const timing = jest.spyOn(Animated, 'timing')
    await show()
    await fireEvent(screen.getByTestId('b'), 'focus')
    const pill = flat(screen.getByTestId('b'))
    expect(pill).toMatchObject({
      borderRadius: 8,
      backgroundColor: c.secondary,
      borderWidth: 3,
      borderColor: c.ring,
    })
    expect(flat(screen.getByText('Zoom in')).fontWeight).toBe('600')
    expect(timing.mock.calls.map(([, o]) => [o.toValue, o.duration])).toEqual([[1.05, 150]])
    await fireEvent(screen.getByTestId('b'), 'blur')
    expect(flat(screen.getByTestId('b')).borderColor).toBe(c.border)
    expect(flat(screen.getByText('Zoom in')).fontWeight).toBe('500')
  })

  // Review finding D on the v3 restyle: the ring went to 2 dp; the design's standard ring is 3 dp
  // (the board's 1 px border and 2 px shadow), as the tiles, menu rows and settings draw it. The
  // edge at rest takes the same width, so the pill keeps its size when the focus comes and goes.
  test('the standard 3 dp ring, and the pill keeps its size from rest to focus: the same edge width, height and padding in every shape', async () => {
    expect(focus.ringWidth).toBe(3)
    const shapes = [
      {},
      { dense: true },
      { compact: true },
      { ground: 'canvas' as const },
      { dense: true, selected: true },
      { dense: true, selected: true, ground: 'canvas' as const },
    ]
    for (const [i, shape] of shapes.entries()) {
      await render(
        <ThemeProvider>
          <TvButton testID={`s${i}`} label="Layout" onPress={() => {}} {...shape} />
        </ThemeProvider>,
      )
      const pill = () => screen.getByTestId(`s${i}`)
      const rest = sizeOf(flat(pill()))
      await fireEvent(pill(), 'focus')
      const focused = sizeOf(flat(pill()))
      await fireEvent(pill(), 'blur')
      expect([shape, rest.borderWidth, focused]).toEqual([shape, focus.ringWidth, rest])
      expect([shape, sizeOf(flat(pill()))]).toEqual([shape, rest])
    }
  })
})

test('it passes on what a focus target needs: preferred, onFocus, Select, the view Up goes to', async () => {
  const onPress = jest.fn()
  const onFocus = jest.fn()
  await render(
    <TvButton
      testID="b"
      label="Layout"
      preferred
      nextFocusUp={7}
      onFocus={onFocus}
      onPress={onPress}
    />,
  )
  const b = screen.getByTestId('b')
  expect(b.props.hasTVPreferredFocus).toBe(true)
  expect(b.props.nextFocusUp).toBe(7)
  await fireEvent(b, 'focus')
  await fireEvent.press(b)
  expect(onFocus).toHaveBeenCalledTimes(1)
  expect(onPress).toHaveBeenCalledTimes(1)
})

test('disabled (task 9a): dimmed, does nothing, and the focus engine passes it by; never preferred', async () => {
  const onPress = jest.fn()
  await render(<TvButton testID="b" label="Interval" preferred disabled onPress={onPress} />)
  const b = screen.getByTestId('b')
  expect(b.props.focusable).toBe(false)
  expect(b.props.hasTVPreferredFocus).toBe(false)
  expect(flat(b).opacity).toBeLessThan(1)
  await fireEvent.press(b)
  expect(onPress).not.toHaveBeenCalled()
  // enabled again: focusable as any control, at full strength
  await render(<TvButton testID="c" label="Interval" onPress={onPress} />)
  expect(screen.getByTestId('c').props.focusable).not.toBe(false)
  expect(flat(screen.getByTestId('c')).opacity).toBeUndefined()
})

// Review finding B on the v3 restyle: while the device code's approval is saved, Change server is
// the one control on the screen. Dimmed, it must still hold the focus, as the pre-v3 control did.
test('focusableWhenDisabled: dimmed and does nothing, but the focus engine still lands on it and it may be the preferred focus', async () => {
  const onPress = jest.fn()
  await render(
    <TvButton
      testID="b"
      label="Change server"
      preferred
      disabled
      focusableWhenDisabled
      onPress={onPress}
    />,
  )
  const b = screen.getByTestId('b')
  expect(b.props.focusable).not.toBe(false)
  expect(b.props.hasTVPreferredFocus).toBe(true)
  expect(flat(b).opacity).toBeLessThan(1)
  await fireEvent.press(b)
  expect(onPress).not.toHaveBeenCalled()
  // enabled, it is any button: the prop changes nothing then
  await render(
    <TvButton testID="c" label="Change server" focusableWhenDisabled onPress={onPress} />,
  )
  expect(screen.getByTestId('c').props.focusable).not.toBe(false)
  await fireEvent.press(screen.getByTestId('c'))
  expect(onPress).toHaveBeenCalledTimes(1)
})

// On the TV a preferred flag that turns from false to true is a requestFocus (react-native-tvos's
// ReactViewManager.setTVPreferredFocus): it is decided as the button is made, never after.
test('preferred is decided as the button is made: dimmed and enabled again never turns it on, and one made while dimmed never takes the focus (task 9a fix round 1)', async () => {
  const show = (disabled: boolean, preferred = true) => (
    <TvButton testID="b" label="15m" preferred={preferred} disabled={disabled} onPress={() => {}} />
  )
  const flag = () => screen.getByTestId('b').props.hasTVPreferredFocus as boolean
  const view = await render(show(false))
  const seen = [flag()]
  // the chart loads again (dimmed), then is ready (enabled): the flag stays as it was made
  await view.rerender(show(true))
  seen.push(flag())
  await view.rerender(show(false))
  seen.push(flag())
  expect(seen).toEqual([true, true, true])
  // the prop asked off later changes nothing either: the flag is the one it was made with
  await view.rerender(show(false, false))
  expect(flag()).toBe(true)
  await view.unmount()
  // made while dimmed (it cannot take the focus then): not preferred, and enabled later neither
  const later = await render(show(true))
  expect(flag()).toBe(false)
  await later.rerender(show(false))
  expect(flag()).toBe(false)
})

test('shrink lets the pill give up width in a full row, its words on one line', async () => {
  await render(<TvButton testID="b" label="BANKNIFTY29DEC2…" shrink onPress={() => {}} />)
  expect(flat(screen.getByTestId('b'))).toMatchObject({ flexShrink: 1, minWidth: 0 })
  expect(screen.getByText('BANKNIFTY29DEC2…').props.numberOfLines).toBe(1)
})

// Milestone 3, task 4: the watchlist's list tabs are dense pills (TV design 5.2's 36 dp tabs row).
test('dense: a 36 dp pill with 16 sp words and 8 dp at the sides, the same fill, edge and ring (the token, defined once)', async () => {
  expect(densePill).toEqual({ height: 36, fontSize: type.caption, paddingX: spacing.sm })
  expect(densePill).toEqual({ height: 36, fontSize: 16, paddingX: 8 })
  const c = tokens.dark
  await render(<TvButton testID="b" label="Banks" dense onPress={() => {}} />)
  expect(flat(screen.getByTestId('b'))).toMatchObject({
    height: 36,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 3,
    backgroundColor: c.secondary,
    borderColor: c.border,
  })
  expect(flat(screen.getByText('Banks')).fontSize).toBe(16)
  await fireEvent(screen.getByTestId('b'), 'focus')
  expect(flat(screen.getByTestId('b')).borderColor).toBe(c.ring)
})

// Review finding E on the v3 restyle: the shown pill (the list tab shown, the expiry shown) took
// the accent edge at rest, the focus ring's colour, so it looked focused, and with the focus on
// another pill the screen showed two accent outlines. The Paper TvButton's `selected` tone (OpenAlgo
// TV v3, component CaDZ) is the pressed fill and the neutral `edge` role (the outline token), its
// words bolder; focused, it takes the accent ring and the focused fill as any pill does. Literal
// values per look, from the Paper file's Live dark and Live light tokens.
describe.each([
  [
    'dark',
    {
      pressed: '#242424',
      edge: '#636363',
      raised: '#131313',
      surface: '#0a0a0a',
      accent: '#f94ad3',
      words: '#f3f3f3',
    },
  ],
  [
    'light',
    {
      pressed: '#ebebeb',
      edge: '#808080',
      raised: '#f6f6f6',
      surface: '#ffffff',
      accent: '#c003a0',
      words: '#0f0f0f',
    },
  ],
] as const)('selected (the one shown), %s', (scheme, want) => {
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))
  const show = (ground: 'canvas' | 'surface') =>
    render(
      <ThemeProvider>
        <TvButton testID="s" label="Banks" dense selected ground={ground} onPress={() => {}} />
        <TvButton testID="n" label="Nifty 50" dense ground={ground} onPress={() => {}} />
      </ThemeProvider>,
    )

  test('the literals are the v3 tokens: the pressed role, and the outline token (the edge role)', () => {
    expect(tokens.roles[scheme].pressed).toBe(want.pressed)
    expect(tokens.roles[scheme].edge).toBe(want.edge)
    expect(outline[scheme]).toBe(want.edge)
    expect(tokens[scheme].ring).toBe(want.accent)
  })

  test.each(['surface', 'canvas'] as const)(
    'at rest on the %s: the pressed fill, the neutral outline edge and bold words, never the accent',
    async (ground) => {
      await show(ground)
      const pill = flat(screen.getByTestId('s'))
      expect(pill).toMatchObject({
        backgroundColor: want.pressed,
        borderColor: want.edge,
        borderWidth: focus.ringWidth,
      })
      expect(pill.borderColor).not.toBe(want.accent)
      expect(flat(screen.getByText('Banks'))).toMatchObject({
        fontWeight: '700',
        color: want.words,
      })
      // the words read on the pressed fill from 3 m, as on any pill
      expect(contrast(want.words, want.pressed)).toBeGreaterThan(7)
      // the edge stands out from the ground the row sits on (the outline token's 3:1)
      expect(contrast(want.edge, want.surface)).toBeGreaterThanOrEqual(3)
      // the pill not shown keeps the quiet look
      expect(flat(screen.getByText('Nifty 50')).fontWeight).toBe('500')
    },
  )

  test.each(['surface', 'canvas'] as const)(
    'on the %s a selected pill at rest never looks like a focused one: its edge 3:1 from the ring or another fill, a grey edge, and one accent outline on the screen',
    async (ground) => {
      await show(ground)
      await fireEvent(screen.getByTestId('n'), 'focus')
      const selected = flat(screen.getByTestId('s'))
      const focused = flat(screen.getByTestId('n'))
      expect(focused.borderColor).toBe(want.accent)
      const edgeApart = contrast(selected.borderColor as string, focused.borderColor as string) >= 3
      const fillApart = selected.backgroundColor !== focused.backgroundColor
      expect({ edgeApart, fillApart, apart: edgeApart || fillApart }).toMatchObject({ apart: true })
      expect(neutral(selected.borderColor as string)).toBe(true)
      expect([selected, focused].filter((s) => s.borderColor === want.accent)).toHaveLength(1)
    },
  )

  test('focused, the selected pill takes the accent ring and the focused fill over its own, and goes back on blur', async () => {
    await show('canvas')
    await fireEvent(screen.getByTestId('s'), 'focus')
    expect(flat(screen.getByTestId('s'))).toMatchObject({
      borderColor: want.accent,
      backgroundColor: want.raised,
      borderWidth: focus.ringWidth,
    })
    expect(flat(screen.getByText('Banks')).fontWeight).toBe('700')
    await fireEvent(screen.getByTestId('s'), 'blur')
    expect(flat(screen.getByTestId('s'))).toMatchObject({
      borderColor: want.edge,
      backgroundColor: want.pressed,
    })
  })
})

// v3 skin (OpenAlgo TV v3 Paper file, TvButton CaDZ): literal values for both looks. The rest
// fill, words and edge come from v3-tokens (the Paper file's Live dark and Live light tokens).
describe.each([
  ['dark', { fill: '#131313', words: '#f3f3f3', edge: '#1e1e1e', focus: '#f94ad3' }],
  ['light', { fill: '#f6f6f6', words: '#0f0f0f', edge: '#e3e3e3', focus: '#c003a0' }],
] as const)('v3 literal values, %s', (scheme, want) => {
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  test('at rest the pill, its words and its edge are the v3 literals', async () => {
    await render(
      <ThemeProvider>
        <TvButton testID="b" label="Layout" onPress={() => {}} />
      </ThemeProvider>,
    )
    expect(flat(screen.getByTestId('b'))).toMatchObject({
      backgroundColor: want.fill,
      borderColor: want.edge,
    })
    expect(flat(screen.getByText('Layout')).color).toBe(want.words)
  })

  test('focused: the ring is the v3 literal, and disabled dims to half strength', async () => {
    await render(
      <ThemeProvider>
        <TvButton testID="b" label="Layout" onPress={() => {}} />
      </ThemeProvider>,
    )
    await fireEvent(screen.getByTestId('b'), 'focus')
    expect(flat(screen.getByTestId('b')).borderColor).toBe(want.focus)
    await render(
      <ThemeProvider>
        <TvButton testID="d" label="Layout" disabled onPress={() => {}} />
      </ThemeProvider>,
    )
    expect(flat(screen.getByTestId('d')).opacity).toBe(0.5)
  })
})
