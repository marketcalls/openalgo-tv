import { type Ref, useState } from 'react'
import { type HostInstance, StyleSheet } from 'react-native'
import { Text } from '../Text'
import { useTheme } from '../theme'
import { densePill, spacing } from '../tokens'
import { Focusable } from './Focusable'

/**
 * A button on the TV (design 5.0: "beautiful, and even kids can handle it"). At rest it already
 * looks like something to press: a rounded pill with the theme's soft fill (`secondary`) and edge
 * (`border`), its words in `secondaryForeground`, readable in light and dark. Focused, Focusable's
 * large ring in the focus colour replaces the edge and the pill grows to 1.05 over 150 ms. The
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
 * among them: bold words and the stronger `ring` edge at rest, under the focus ring when focused.
 * `ground` is the ground the pill sits on, as the v3 Paper TvButton has it: on `surface` (the
 * default, the app's rest fill) the pill fills with `secondary`; on `canvas` it fills with the
 * palette's `card` (the v3 surface) at rest and `secondary` when focused, as the board's tabs do.
 * `mono` sets the words in the monospace role (the kit's `mono`), for a value such as a symbol or
 * an interval on the chart's top bar; left out, the words are the default sans.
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
  /** The native tag of the view Up goes to (Focusable). */
  nextFocusUp?: number
  /** The native tag of the view Down goes to (Focusable). */
  nextFocusDown?: number
  ref?: Ref<HostInstance>
}) {
  const { c } = useTheme()
  const [pref] = useState(preferred && !disabled)
  const [focused, setFocused] = useState(false)
  return (
    <Focusable
      ref={ref}
      testID={testID}
      preferred={pref}
      disabled={disabled}
      skip={disabled}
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
      restBorderColor={selected ? c.ring : c.border}
      ringWidth={2}
      ringColor={c.ring}
      style={[
        styles.pill,
        compact ? styles.compact : null,
        dense ? styles.dense : null,
        // on the canvas the pill is the surface at rest and the raised ground when focused (Paper)
        { backgroundColor: ground === 'canvas' && !focused ? c.card : c.secondary },
        shrink ? styles.shrink : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text
        numberOfLines={1}
        variant={compact || dense ? 'caption' : undefined}
        style={[
          { color: c.secondaryForeground, fontWeight: focused ? '600' : '500' },
          mono ? styles.mono : null,
          selected ? styles.selected : null,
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
  disabled: { opacity: 0.5 },
})
