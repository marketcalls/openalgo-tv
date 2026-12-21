import { Fragment } from 'react'
import { Text, View } from 'react-native'
import { buildTheme, type Scheme, useTheme } from '../theme'

export const TV_HINT_DEFAULT_TEXT = 'OK: open chart · Down: watchlist and tools · Up: top bar'

/**
 * The hint line at the foot of a signed-in TV screen (Paper: TvHint, Live light and Live dark).
 * It says what the remote keys do where the focus is, in the app's own words. Each part is
 * split at its first ": ": the key before the colon is set in the text colour and bold, the
 * action after it in the secondary text colour. Parts are separated by a muted " · ".
 * The line is not focusable and holds no focus ring; it only reads the focus, so it takes no
 * key handling. `theme` picks the look; left out, the line follows the app's theme.
 */
export function TvHint({ theme, text = TV_HINT_DEFAULT_TEXT }: { theme?: Scheme; text?: string }) {
  const ambient = useTheme()
  const { c } = theme ? buildTheme(theme) : ambient
  const parts = text === '' ? [] : text.split(' · ')
  return (
    <View
      testID="tv-hint"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: 32,
        flexShrink: 0,
      }}
    >
      <Text
        testID="tv-hint-text"
        numberOfLines={1}
        style={{ fontSize: 24, lineHeight: 32, color: c.textSecondary }}
      >
        {parts.map((part, i) => {
          const at = part.indexOf(': ')
          const key = at > 0 ? part.slice(0, at + 1) : ''
          const rest = at > 0 ? part.slice(at + 1) : part
          return (
            <Fragment key={part}>
              {i > 0 ? <Text style={{ color: c.mutedForeground }}>{'  ·  '}</Text> : null}
              {key !== '' ? (
                <Text style={{ color: c.foreground, fontWeight: '600' }}>{key}</Text>
              ) : null}
              <Text style={{ color: c.textSecondary }}>{rest}</Text>
            </Fragment>
          )
        })}
      </Text>
    </View>
  )
}
