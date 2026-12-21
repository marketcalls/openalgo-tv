// A button on the TV (design 5.0, "beautiful, and even kids can handle it"): before it has the
// focus it already looks like something to press, a rounded pill with a soft fill and edge from
// the theme, its words readable in light and dark; focused, the large ring and the gentle grow.
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Animated, StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '../theme'
import { densePill, focus, spacing, type } from '../tokens'
import { tokens } from '../v3-tokens'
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

/** A style colour as red, green and blue (0 to 255) and its alpha (0 to 1). */
function channels(colour: string): [number, number, number, number] {
  if (colour === 'transparent') return [0, 0, 0, 0]
  const fn = /^rgba\((\d+), *(\d+), *(\d+), *([\d.]+)\)$/.exec(colour)
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3]), Number(fn[4])]
  if (!/^#[0-9a-f]{6}$/i.test(colour)) throw new Error(`not a colour this test reads: ${colour}`)
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(colour.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ]
  return [r, g, b, 1]
}
/** The alpha a colour is drawn at: its own, times the opacity of the view that draws it. */
const alphaOf = (colour: string, opacity = 1) => channels(colour)[3] * opacity
/** The colour the eye sees: a style colour at its alpha and a view's opacity over a #rrggbb ground. */
function seen(colour: string, ground: string, opacity = 1): string {
  const [r, g, b] = channels(colour)
  const [R, G, B] = channels(ground)
  const k = alphaOf(colour, opacity)
  return `#${[
    [r, R],
    [g, G],
    [b, B],
  ]
    .map(([x, y]) => Math.round((x as number) * k + (y as number) * (1 - k)))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`
}
/**
 * The focus or the blur as the TV's focus engine delivers it. Pressability hands a view's focus
 * and blur to its handlers whether or not the control is disabled (a dimmed Change server still
 * takes the focus), but the testing library's fireEvent drops every event on a view whose
 * responder declines a touch, a disabled Pressable's; so this calls the view's handler itself.
 */
const tvFocus = (id: string, kind: 'focus' | 'blur') =>
  act(() => {
    const view = screen.getByTestId(id)
    ;(kind === 'focus' ? view.props.onFocus : view.props.onBlur)({ nativeEvent: {} })
  })
/** The colour a pill's `ground` names: the surface (the app's rest fill) or the canvas. */
const groundColour = (scheme: 'dark' | 'light', ground: 'canvas' | 'surface') =>
  ground === 'canvas' ? tokens.roles[scheme].canvas : tokens[scheme].background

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

  // Review findings 3 and 4: WCAG 2.4.13 (focus appearance) asks 3:1 between the same pixels
  // focused and unfocused. The ring is drawn where the edge lies at rest, so in every state a
  // pill can take the focus in, the edge as the eye sees it at rest (its colour at the pill's
  // opacity over the ground) and the ring as the eye sees it are 3:1 apart. A selected pill's
  // grey outline was 1.41:1 (light) and 1.99:1 (dark) from the accent; a dimmed pill's ring at
  // half strength was 2.26:1 (light) and 2.20:1 (dark) from its dimmed edge, on the surface.
  test('WCAG 2.4.13: in every state at rest, the edge the eye sees and the ring it sees when focused are 3:1 apart', async () => {
    const states = [
      { name: 'default' },
      { name: 'dense', dense: true },
      { name: 'compact', compact: true },
      { name: 'on the surface', ground: 'surface' },
      { name: 'on the canvas', ground: 'canvas' },
      { name: 'selected', selected: true },
      { name: 'selected, dense, on the surface', dense: true, selected: true },
      { name: 'selected, dense, on the canvas', dense: true, selected: true, ground: 'canvas' },
      { name: 'disabled', disabled: true, focusableWhenDisabled: true },
      {
        name: 'disabled, on the canvas',
        disabled: true,
        focusableWhenDisabled: true,
        ground: 'canvas',
      },
    ] as const
    for (const [i, { name, ...state }] of states.entries()) {
      await render(
        <ThemeProvider>
          <TvButton testID={`w${i}`} label="Layout" onPress={() => {}} {...state} />
        </ThemeProvider>,
      )
      const ground = groundColour(scheme, 'ground' in state ? state.ground : 'surface')
      const edgeSeen = () => {
        const pill = flat(screen.getByTestId(`w${i}`))
        return seen(pill.borderColor as string, ground, pill.opacity as number | undefined)
      }
      const rest = edgeSeen()
      await tvFocus(`w${i}`, 'focus')
      const ring = edgeSeen()
      const ratio = contrast(rest, ring)
      expect({ scheme, name, rest, ring, ratio, apart: ratio >= 3 }).toEqual({
        scheme,
        name,
        rest,
        ring,
        ratio,
        apart: true,
      })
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

// Review finding 4: Change server, dimmed while the approval is saved, is the one control and
// has the focus, and its ring was drawn at the 0.5 disabled opacity: 2.48:1 (light) and 2.35:1
// (dark) against the ground, under WCAG 1.4.11's 3:1 (v0.1.2 drew it at full strength). The ring
// is now the full ring colour; the fill and the words stay at half, at rest and focused.
describe.each(['dark', 'light'] as const)('focusableWhenDisabled with the focus, %s', (scheme) => {
  const c = tokens[scheme]
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  test.each(['surface', 'canvas'] as const)(
    'on the %s: the ring at full strength, 3:1 or more against the ground; the fill and the words still at half',
    async (ground) => {
      await render(
        <ThemeProvider>
          <TvButton
            testID="b"
            label="Change server"
            disabled
            focusableWhenDisabled
            ground={ground}
            onPress={() => {}}
          />
        </ThemeProvider>,
      )
      const under = groundColour(scheme, ground)
      const look = () => {
        const pill = flat(screen.getByTestId('b'))
        const words = flat(screen.getByText('Change server'))
        const opacity = pill.opacity as number | undefined
        return {
          edge: seen(pill.borderColor as string, under, opacity),
          fill: alphaOf(pill.backgroundColor as string, opacity),
          fillColour: channels(pill.backgroundColor as string).slice(0, 3),
          words:
            alphaOf(words.color as string, opacity) * ((words.opacity as number | undefined) ?? 1),
        }
      }
      const rest = look()
      expect({ fill: rest.fill, words: rest.words }).toEqual({ fill: 0.5, words: 0.5 })
      await tvFocus('b', 'focus')
      const focused = look()
      // the ring the eye sees is the full ring colour, so its contrast against the ground is
      // the ring colour's own
      expect(focused.edge).toBe(c.ring)
      const ratio = contrast(focused.edge, under)
      expect(ratio).toBeCloseTo(contrast(c.ring, under), 6)
      expect({ scheme, ground, ratio, reaches: ratio >= 3 }).toEqual({
        scheme,
        ground,
        ratio,
        reaches: true,
      })
      // still dimmed: the fill (the raised fill a focused pill takes) and the words at half
      expect(focused).toMatchObject({
        fill: 0.5,
        fillColour: channels(c.secondary).slice(0, 3),
        words: 0.5,
      })
      await tvFocus('b', 'blur')
      expect(look()).toEqual(rest)
    },
  )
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
// another pill the screen showed two accent outlines. Review finding 3 then found its fix (the
// pressed fill and the grey outline edge) too quiet: focus moved its edge from that grey to the
// accent at 1.41:1 (light) and 1.99:1 (dark), under WCAG 2.4.13's 3:1, and its fill was 1.10:1
// and 1.20:1 from the focused fill. The owner's ruling: the one shown is an ink-filled pill (the
// palette's primary, its words on-ink and bold) with the faint line edge every pill has at rest,
// so focus moves its edge from the line to the accent as on any pill; focused, it keeps the ink
// fill and takes the accent ring and the grow. Literal values per look, from the Paper file's
// Live dark and Live light tokens.
describe.each([
  [
    'dark',
    {
      ink: '#f3f3f3',
      onInk: '#0a0a0a',
      line: '#1e1e1e',
      surface: '#0a0a0a',
      canvas: '#040404',
      accent: '#f94ad3',
      words: '#f3f3f3',
    },
  ],
  [
    'light',
    {
      ink: '#0f0f0f',
      onInk: '#fcfcfc',
      line: '#e3e3e3',
      surface: '#ffffff',
      canvas: '#f5f5f5',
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
  const under = (ground: 'canvas' | 'surface') => (ground === 'canvas' ? want.canvas : want.surface)

  test('the literals are the v3 tokens: the ink (primary), the on-ink words, the line edge (border)', () => {
    expect(tokens[scheme].primary).toBe(want.ink)
    expect(tokens.roles[scheme].ink).toBe(want.ink)
    expect(tokens[scheme].primaryForeground).toBe(want.onInk)
    expect(tokens.roles[scheme].onInk).toBe(want.onInk)
    expect(tokens[scheme].border).toBe(want.line)
    expect(tokens[scheme].ring).toBe(want.accent)
    expect(tokens[scheme].background).toBe(want.surface)
    expect(tokens.roles[scheme].canvas).toBe(want.canvas)
  })

  test.each(['surface', 'canvas'] as const)(
    'at rest on the %s: the ink fill, the line edge every pill has at rest, and bold on-ink words; never the accent',
    async (ground) => {
      await show(ground)
      const pill = flat(screen.getByTestId('s'))
      expect(pill).toMatchObject({
        backgroundColor: want.ink,
        borderColor: want.line,
        borderWidth: focus.ringWidth,
      })
      expect(pill.borderColor).not.toBe(want.accent)
      // the same edge as the pill beside it at rest
      expect(pill.borderColor).toBe(flat(screen.getByTestId('n')).borderColor)
      expect(flat(screen.getByText('Banks'))).toMatchObject({
        fontWeight: '700',
        color: want.onInk,
      })
      // the words read on the ink from 3 m, as on any pill
      expect(contrast(want.onInk, want.ink)).toBeGreaterThan(7)
      // the pill stands out from the ground the row sits on (WCAG 1.4.11's 3:1): its ink fill
      // does, where the grey outline edge did before
      expect(contrast(want.ink, under(ground))).toBeGreaterThanOrEqual(3)
      // the pill not shown keeps the quiet look
      expect(flat(screen.getByText('Nifty 50'))).toMatchObject({
        fontWeight: '500',
        color: want.words,
      })
    },
  )

  test.each(['surface', 'canvas'] as const)(
    'on the %s a selected pill at rest is 3:1 or more in fill from an unselected one at rest, and its words reach 4.5:1 on its fill',
    async (ground) => {
      await show(ground)
      const selected = flat(screen.getByTestId('s'))
      const other = flat(screen.getByTestId('n'))
      const fills = contrast(selected.backgroundColor as string, other.backgroundColor as string)
      const words = contrast(
        flat(screen.getByText('Banks')).color as string,
        selected.backgroundColor as string,
      )
      expect({ scheme, ground, fills, words, apart: fills >= 3, reads: words >= 4.5 }).toEqual({
        scheme,
        ground,
        fills,
        words,
        apart: true,
        reads: true,
      })
    },
  )

  test.each(['surface', 'canvas'] as const)(
    "on the %s a selected pill at rest never looks like a focused one: its edge and its fill each 3:1 from the focused pill's, a grey edge, and one accent outline on the screen",
    async (ground) => {
      await show(ground)
      await fireEvent(screen.getByTestId('n'), 'focus')
      const selected = flat(screen.getByTestId('s'))
      const focused = flat(screen.getByTestId('n'))
      expect(focused.borderColor).toBe(want.accent)
      const edgeApart = contrast(selected.borderColor as string, focused.borderColor as string) >= 3
      const fillApart =
        contrast(selected.backgroundColor as string, focused.backgroundColor as string) >= 3
      expect({ edgeApart, fillApart }).toEqual({ edgeApart: true, fillApart: true })
      expect(neutral(selected.borderColor as string)).toBe(true)
      expect([selected, focused].filter((s) => s.borderColor === want.accent)).toHaveLength(1)
    },
  )

  test('focused, the selected pill keeps its ink fill and bold on-ink words, takes the accent ring and the grow, and goes back on blur', async () => {
    const timing = jest.spyOn(Animated, 'timing')
    await show('canvas')
    await fireEvent(screen.getByTestId('s'), 'focus')
    expect(flat(screen.getByTestId('s'))).toMatchObject({
      borderColor: want.accent,
      backgroundColor: want.ink,
      borderWidth: focus.ringWidth,
    })
    expect(flat(screen.getByText('Banks'))).toMatchObject({
      fontWeight: '700',
      color: want.onInk,
    })
    expect(timing.mock.calls.map(([, o]) => [o.toValue, o.duration])).toEqual([[1.05, 150]])
    // WCAG 2.4.13: the edge's pixels go from the line to the accent at 3:1 or more
    expect(contrast(want.line, want.accent)).toBeGreaterThanOrEqual(3)
    await fireEvent(screen.getByTestId('s'), 'blur')
    expect(flat(screen.getByTestId('s'))).toMatchObject({
      borderColor: want.line,
      backgroundColor: want.ink,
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
