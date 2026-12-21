import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { buildTheme, type Scheme, useTheme } from '../theme'
import { spacing, type } from '../tokens'
import { tokens } from '../v3-tokens'
import { lineOf } from './box'
import { TV_HINT_DEFAULT_TEXT, TvHint } from './TvHint'

/**
 * The heading title's size: the app's heading size (v0.1.2's), 26 sp on a 32 dp line, tracked
 * -0.02em as the board's title is. TvFrame's `heading` title, and the reason a notice screen sets
 * in its body (review finding 1 on the v3 restyle).
 */
export const TV_HEADING_TITLE = {
  fontSize: type.heading,
  lineHeight: lineOf(type.heading),
  letterSpacing: -0.52,
} as const

/**
 * The frame of a TV screen (Paper: TvFrame, Live light and Live dark, OpenAlgo TV v3). It fills the
 * screen inside the safe area (48 dp at the sides, 27 dp top and bottom), then an optional title,
 * the body, and the hint line at the foot. `ground` picks the canvas or the surface colour behind
 * the screen; `title` is empty for none, and `hint` is empty for a screen without one (onboarding).
 * The frame holds no focusable view: the hint only reads the focus, and focus rings and D-pad moves
 * belong to the children. `theme` picks the look; left out, the frame follows the app's theme.
 * `titleSize` is `heading` unless a screen asks for `display`: `heading` is the app's heading size,
 * 26 over 32 (v0.1.2's), and `display` the board's 48 over 56. The board is drawn at about twice the
 * 960 x 540 dp screen, so its sizes are not the app's (review findings A and 1 on the v3 restyle: the
 * device code and notice screens ran past the content box): a screen gets the board's size only by
 * asking for it.
 */
export function TvFrame({
  theme,
  ground = 'canvas',
  title = '',
  titleSize = 'heading',
  hint = TV_HINT_DEFAULT_TEXT,
  gap = 24,
  children,
}: {
  theme?: Scheme
  ground?: 'canvas' | 'surface'
  /** Screen title, empty for none. */
  title?: string
  /** The title's size (see the note above); `heading` when left out. */
  titleSize?: 'display' | 'heading'
  /** The hint line; empty for a screen without one. */
  hint?: string
  gap?: number
  children?: ReactNode
}) {
  const ambient = useTheme()
  const scheme = theme ?? ambient.scheme
  const { c } = buildTheme(scheme)
  // The canvas role is not in the screen palette (it holds the surface as `background`), so the
  // ground is read from the same v3 roles the palette is built from.
  const roles = tokens.roles[scheme]
  return (
    <View
      testID="tv-frame"
      style={[
        styles.frame,
        { gap, backgroundColor: ground === 'canvas' ? roles.canvas : roles.surface },
      ]}
    >
      {title !== '' ? (
        <Text
          testID="tv-frame-title"
          accessibilityRole="header"
          style={[styles.title, styles[titleSize], { color: c.foreground }]}
        >
          {title}
        </Text>
      ) : null}
      <View testID="tv-frame-body" style={styles.body}>
        {children}
      </View>
      {hint !== '' ? <TvHint theme={scheme} text={hint} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    paddingHorizontal: spacing.safeX,
    paddingVertical: spacing.safeY,
    overflow: 'hidden',
  },
  title: { fontWeight: '600', flexShrink: 0 },
  display: { fontSize: 48, lineHeight: 56, letterSpacing: -0.96 },
  heading: TV_HEADING_TITLE,
  body: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
  },
})
