// OpenAlgo Desktop without device sign-in (owner 2026-11-30): it answers as OpenAlgo does, but the
// TV signs in only with device sign-in, which Desktop does not offer yet. Check again asks again.
// The look is the v3 Notice board (Paper: "Notice / Live dark" a6O4 and "Notice / Live light" a6PC,
// OpenAlgo TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9): the reason as a 48 over 56 heading, the fix at 30 over
// 40, then Check again (the primary button, first focus) and Change server, 24 dp above the buttons.
// The board's TvNoticeScreen component is laid out here, as not-ready.tsx does; Notice.tsx stays the
// shared notice of the screens not yet restyled.
import { Redirect, useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useOnboarding } from '~/features/onboarding/context'
import { DESKTOP_COPY, desktopNotYetFix } from '~/features/onboarding/copy'
import { useServerSubmit } from '~/features/onboarding/useServerSubmit'
import { Text } from '~/ui/Text'
import { useTheme } from '~/ui/theme'
import { TvButton } from '~/ui/tv/TvButton'
import { TvFrame } from '~/ui/tv/TvFrame'

export default function DesktopNotYetRoute() {
  const { draft } = useOnboarding()
  const router = useRouter()
  const { c } = useTheme()
  const { busy, error, submit } = useServerSubmit()
  const server = draft.server
  if (!server) return <Redirect href="/server" />
  return (
    <TvFrame ground="canvas" title="" hint="" gap={0}>
      <View style={styles.notice}>
        <Text testID="desktop-not-yet-reason" accessibilityRole="header" style={styles.reason}>
          {DESKTOP_COPY.reason}
        </Text>
        <Text testID="desktop-not-yet-fix" style={styles.fix}>
          {desktopNotYetFix(server.version)}
        </Text>
        {error ? (
          <Text
            testID="desktop-not-yet-error"
            accessibilityRole="alert"
            style={[styles.error, { color: c.destructive }]}
          >
            {error}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <TvButton
            testID="desktop-not-yet-check"
            label={busy ? 'Checking…' : DESKTOP_COPY.check}
            preferred
            onPress={() => void submit(server.url, { nav: 'replace', here: '/desktop-not-yet' })}
          />
          <TvButton
            testID="desktop-not-yet-back"
            label={DESKTOP_COPY.back}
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
