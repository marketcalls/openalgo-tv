import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { buildTheme, type Scheme, useTheme } from '../theme'
import { spacing } from '../tokens'
import { tokens } from '../v3-tokens'
import { TV_HINT_DEFAULT_TEXT, TvHint } from './TvHint'

/**
 * The frame of a TV screen (Paper: TvFrame, Live light and Live dark, OpenAlgo TV v3). It fills the
 * screen inside the safe area (48 dp at the sides, 27 dp top and bottom), then an optional title,
 * the body, and the hint line at the foot. `ground` picks the canvas or the surface colour behind
 * the screen; `title` is empty for none, and `hint` is empty for a screen without one (onboarding).
 * The frame holds no focusable view: the hint only reads the focus, and focus rings and D-pad moves
 * belong to the children. `theme` picks the look; left out, the frame follows the app's theme.
 */
export function TvFrame({
  theme,
  ground = 'canvas',
  title = '',
  hint = TV_HINT_DEFAULT_TEXT,
  gap = 24,
  children,
}: {
  theme?: Scheme
  ground?: 'canvas' | 'surface'
  /** Screen title, empty for none. */
  title?: string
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
          style={[styles.title, { color: c.foreground }]}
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
  title: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: '600',
    letterSpacing: -0.96,
    flexShrink: 0,
  },
  body: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 0,
  },
})
