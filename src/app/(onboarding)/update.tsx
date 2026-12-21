// A web server with no device sign-in discovery that names no version at MIN_SERVER_VERSION or
// later (device-only design 3 and 4.2): the release to update to, what the server runs, how to
// update it. The TV has no browser, so the steps are text to read.
// The look is the v3 Notice board's colours (Paper: "Notice / Live dark / Update OpenAlgo" a6O0 and
// "Notice / Live light / Update OpenAlgo" a6P8, OpenAlgo TV v3) at the app's v0.1.2 sizes (the board
// is drawn at about twice the 960 x 540 dp screen, review finding 1 on the v3 restyle): the reason
// is TvFrame's heading title (26 over 32), the fix, the two install lines and an error are the body
// size (20 over 24) in the text colour, then Check again and Change server, 24 dp above the buttons.
// No hint line on this board.
import { Redirect, useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useOnboarding } from '~/features/onboarding/context'
import { UPDATE_COPY, updateVersionText } from '~/features/onboarding/copy'
import { useServerSubmit } from '~/features/onboarding/useServerSubmit'
import { Text } from '~/ui/Text'
import { useTheme } from '~/ui/theme'
import { type } from '~/ui/tokens'
import { lineOf } from '~/ui/tv/box'
import { TvButton } from '~/ui/tv/TvButton'
import { TV_HEADING_TITLE, TvFrame } from '~/ui/tv/TvFrame'

export default function UpdateRoute() {
  const { draft } = useOnboarding()
  const router = useRouter()
  const { c } = useTheme()
  const { busy, error, submit } = useServerSubmit()
  const server = draft.server
  if (!server) return <Redirect href="/server" />
  return (
    <TvFrame ground="canvas" title="" hint="" gap={0}>
      <View testID="update-notice" style={styles.notice}>
        <Text
          testID="update-reason"
          variant="heading"
          accessibilityRole="header"
          style={styles.reason}
        >
          {UPDATE_COPY.floor}
        </Text>
        <Text testID="update-fix" style={styles.line}>
          {updateVersionText(server.version)}
        </Text>
        <View testID="update-extra" style={styles.extra}>
          <Text testID="update-native" style={styles.line}>
            {UPDATE_COPY.native}
          </Text>
          <Text testID="update-docker" style={styles.line}>
            {UPDATE_COPY.docker}
          </Text>
        </View>
        {error ? (
          <Text
            testID="update-error"
            accessibilityRole="alert"
            style={[styles.error, { color: c.destructive }]}
          >
            {error}
          </Text>
        ) : null}
        <View testID="update-actions" style={styles.actions}>
          <TvButton
            testID="update-check"
            label={busy ? 'Checking…' : UPDATE_COPY.check}
            preferred
            onPress={() => void submit(server.url, { nav: 'replace', here: '/update' })}
          />
          <TvButton
            testID="update-back"
            label={UPDATE_COPY.back}
            onPress={() => router.dismissTo('/server')}
          />
        </View>
      </View>
    </TvFrame>
  )
}

const styles = StyleSheet.create({
  notice: { width: '100%', maxWidth: 1440, gap: 24 },
  // the heading Text variant on TvFrame's heading-title line, tracked as the frame's title is
  reason: TV_HEADING_TITLE,
  line: { fontSize: type.body, lineHeight: lineOf(type.body) },
  extra: { gap: 8 },
  error: { fontSize: type.body, lineHeight: lineOf(type.body), fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 16, paddingTop: 24 },
})
