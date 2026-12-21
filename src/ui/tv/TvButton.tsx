import { type Ref, useState } from 'react'
import { type HostInstance, StyleSheet } from 'react-native'
import { Text } from '../Text'
import { useTheme } from '../theme'
import { densePill, spacing } from '../tokens'
import { Focusable } from './Focusable'

/** How strong a dimmed (disabled) pill's fill, words and edge at rest are drawn. */
const DIMMED = 0.5

/** A #rrggbb colour at an alpha, for a fill dimmed on its own (the ring beside it at full). */
function atAlpha(hex: string, alpha: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * A button on the TV (design 5.0: "beautiful, and even kids can handle it"). At rest it already
 * looks like something to press: a rounded pill with the theme's soft fill (`secondary`) and edge
 * (`border`), its words in `secondaryForeground`, readable in light and dark. Focused, Focusable's
 * standard 3 dp ring (`focus.ringWidth`) in the accent replaces the edge and the pill grows to 1.05
 * over 150 ms; the edge at rest is as wide as the ring, so the pill keeps its size (review finding
 * D on the v3 restyle: the design's ring is 3 dp, as the tiles, menu rows and settings draw it). The
 * chart tools and the chart's top bar use it. `disabled` dims it and takes it out of the focus
 * engine's moves (the chart not ready yet, task 9a); `shrink` lets it give up width in a full row,
 * its words ending in an ellipsis.
 * `preferred` is decided as the button is made, never after (task 9a fix round 1): on the TV a
 * preferred flag that turns from false to true is a requestFocus (react-native-tvos), so a button
 * dimmed while the chart loads and enabled again at ready would pull the focus out of the chart.
 * A button made while dimmed is not preferred (it cannot take the focus then). To ask for the
 * focus again, make the button again (a new `key`), as the chart's top bar does.
 * `compact` is the same pill with caption-size words and little padding, for a button inside a
 * one-line notice over the chart (the sync line's Sync now, task 9b); `onBlur` hears the focus go.
 * `dense` is the dense pill (`densePill`: 36 dp high, caption words, 8 dp at the sides) for a row
 * of many, such as the watchlist's list tabs (Milestone 3, task 4); `selected` marks the one shown
 * among them (a list tab, an expiry): the ink pill, filled with the ink (the palette's `primary`)
 * and its words on-ink (`primaryForeground`) and bold, with the same faint `border` edge as any
 * pill at rest. Its fill stands 3:1 or more from the pills beside it, and the focus moves its edge
 * from the line to the accent at 3:1 or more, WCAG 2.4.13's change between the same pixels (review
 * finding 3, the owner's ruling: the pressed fill and grey outline before moved 1.41:1 light and
 * 1.99:1 dark). Never the accent at rest, which is the focus ring's alone (review finding E on the
 * v3 restyle: an accent edge at rest looked focused, and put two accent outlines on the screen);
 * focused, it keeps the ink fill and takes the ring and the grow.
 * `ground` is the ground the pill sits on, as the v3 Paper TvButton has it: on `surface` (the
 * default, the app's rest fill) the pill fills with `secondary`; on `canvas` it fills with the
 * palette's `card` (the v3 surface) at rest and `secondary` when focused, as the board's tabs do.
 * `mono` sets the words in the monospace role (the kit's `mono`), for a value such as a symbol or
 * an interval on the chart's top bar; left out, the words are the default sans.
 * `focusableWhenDisabled` keeps a dimmed button in the focus engine's moves, and lets it be the
 * preferred focus: it still does nothing when pressed. It is for the one control left on a screen
 * that waits, so the focus has somewhere to be (the device code's Change server while an approval
 * is saved, review finding B on the v3 restyle). Dimmed, the pill is drawn at half strength; with
 * the focus, its ring is at full strength and only its fill and words stay at half (review finding
 * 4: a ring at half strength was under WCAG 1.4.11's 3:1 against the ground).
 */
export function TvButton({
  label,
  testID,
  onPress,
  onFocus,
  onBlur,
  preferred = false,
  disabled = false,
  shrink = false,
  compact = false,
  dense = false,
  selected = false,
  ground = 'surface',
  mono = false,
  focusableWhenDisabled = false,
  nextFocusUp,
  nextFocusDown,
  ref,
}: {
  label: string
  testID: string
  onPress: () => void
  onFocus?: () => void
  onBlur?: () => void
  preferred?: boolean
  disabled?: boolean
  shrink?: boolean
  compact?: boolean
  dense?: boolean
  selected?: boolean
  /** The ground the pill sits on (see the note above); `surface` when left out. */
  ground?: 'canvas' | 'surface'
  /** The words in the monospace role (see the note above); the default sans when left out. */
  mono?: boolean
  /** Dimmed, still focusable and possibly preferred (see the note above). */
  focusableWhenDisabled?: boolean
  /** The native tag of the view Up goes to (Focusable). */
  nextFocusUp?: number
  /** The native tag of the view Down goes to (Focusable). */
  nextFocusDown?: number
  ref?: Ref<HostInstance>
}) {
  const { c } = useTheme()
  // dimmed, it leaves the focus engine's moves unless it is to keep the focus
  const skip = disabled && !focusableWhenDisabled
  const [pref] = useState(preferred && !skip)
  const [focused, setFocused] = useState(false)
  // the one shown is the ink, at rest and focused; the others are the surface on the canvas and
  // the raised ground on the surface at rest, and the raised ground focused
  const fill = selected ? c.primary : focused || ground !== 'canvas' ? c.secondary : c.card
  // dimmed with the focus: the ring at full strength, so the fill and the words dim on their own
  const dimmedApart = disabled && focused
  return (
    <Focusable
      ref={ref}
      testID={testID}
      preferred={pref}
      disabled={disabled}
      skip={skip}
      onFocus={() => {
        setFocused(true)
        onFocus?.()
      }}
      onBlur={() => {
        setFocused(false)
        onBlur?.()
      }}
      onPress={onPress}
      nextFocusUp={nextFocusUp}
      nextFocusDown={nextFocusDown}
      // every pill, the one shown too, has the line edge at rest: the accent is the focus ring's
      restBorderColor={c.border}
      ringColor={c.ring}
      style={[
        styles.pill,
        compact ? styles.compact : null,
        dense ? styles.dense : null,
        { backgroundColor: dimmedApart ? atAlpha(fill, DIMMED) : fill },
        shrink ? styles.shrink : null,
        disabled && !dimmedApart ? styles.dimmed : null,
      ]}
    >
      <Text
        numberOfLines={1}
        variant={compact || dense ? 'caption' : undefined}
        style={[
          {
            color: selected ? c.primaryForeground : c.secondaryForeground,
            fontWeight: focused ? '600' : '500',
          },
          mono ? styles.mono : null,
          selected ? styles.selected : null,
          dimmedApart ? styles.dimmed : null,
        ]}
      >
        {label}
      </Text>
    </Focusable>
  )
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { paddingVertical: 0 },
  dense: { height: densePill.height, paddingHorizontal: densePill.paddingX, paddingVertical: 0 },
  mono: { fontFamily: 'monospace' },
  selected: { fontWeight: '700' },
  shrink: { flexShrink: 1, minWidth: 0 },
  dimmed: { opacity: DIMMED },
})
