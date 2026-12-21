// The server says device sign-in is off because the server is not ready (its API_KEY_PEPPER is too
// short): an admin fixes it on the server, then Check again.
// The look is the v3 Notice board (Paper: "Notice / Live dark" a6O2 and "Notice / Live light" a6PA,
// OpenAlgo TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9): the reason as a 48 over 56 heading, the fix at 30 over
// 40, then Check again and Change server, 24 dp above the buttons. The board's TvNoticeScreen
// component is laid out here, as device-off.tsx does; Notice.tsx stays the shared notice of the
// screens not yet restyled.
import { Redirect, useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useOnboarding } from '~/features/onboarding/context'
import { deviceOffText, NOT_READY_COPY } from '~/features/onboarding/copy'
import { useServerSubmit } from '~/features/onboarding/useServerSubmit'
import { Text } from '~/ui/Text'
import { useTheme } from '~/ui/theme'
import { TvButton } from '~/ui/tv/TvButton'
import { TvFrame } from '~/ui/tv/TvFrame'

export default function NotReadyRoute() {
  const { draft } = useOnboarding()
  const router = useRouter()
  const { c } = useTheme()
  const { busy, error, submit } = useServerSubmit()
  const server = draft.server
  if (!server) return <Redirect href="/server" />
  const text = deviceOffText({ kind: 'not_ready' }, server.product)
  return (
    <TvFrame ground="canvas" title="" hint="" gap={0}>
      <View style={styles.notice}>
        <Text testID="not-ready-reason" accessibilityRole="header" style={styles.reason}>
          {text.reason}
        </Text>
        <Text testID="not-ready-fix" style={styles.fix}>
          {text.fix}
        </Text>
        {error ? (
          <Text
            testID="not-ready-error"
            accessibilityRole="alert"
            style={[styles.error, { color: c.destructive }]}
          >
            {error}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <TvButton
            testID="not-ready-check"
            label={busy ? 'Checking…' : NOT_READY_COPY.check}
            preferred
            onPress={() => void submit(server.url, { nav: 'replace', here: '/not-ready' })}
          />
          <TvButton
            testID="not-ready-back"
            label={NOT_READY_COPY.back}
            onPress={() => router.dismissTo('/server')}
          />
        </View>
      </View>
    </TvFrame>
  )
}

const styles = StyleSheet.create({
  notice: { width: '100%', maxWidth: 1440, gap: 24 },
  reason: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: '600',
    letterSpacing: -0.96,
  },
  fix: { fontSize: 30, lineHeight: 40 },
  error: { fontSize: 24, lineHeight: 32, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 16, paddingTop: 24 },
})
