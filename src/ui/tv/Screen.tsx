import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Text } from '../Text'
import { useTheme } from '../theme'
import { spacing } from '../tokens'

/**
 * A TV screen: the safe area (48 dp at the sides, 27 dp top and bottom) on the theme background.
 * `background` is a screen's own ground when its Paper board uses the canvas, not the surface
 * (the watchlist's Live light canvas, #f5f5f5); left out, the theme's background.
 */
export function Screen({
  children,
  title,
  background,
}: {
  children: ReactNode
  title?: string
  background?: string
}) {
  const { c } = useTheme()
  return (
    <View testID="screen" style={[styles.screen, { backgroundColor: background ?? c.background }]}>
      {title ? (
        <Text variant="heading" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.safeX, paddingVertical: spacing.safeY },
  title: { marginBottom: spacing.md },
})
