// "Device sign-in is turned off on this server" and its kin (device-only design 4.1): the server
// answered but cannot sign this TV in. It says why and which Admin page an admin changes it on;
// the TV has no browser, so the page's address is a line to open on a phone or computer.
// The look is the v3 Notice board (Paper: "Notice / Live dark" a6N8 and "Notice / Live light" a6P6,
// OpenAlgo TV v3): the reason as a 48 over 56 heading, the fix at 30 over 40, the admin line at
// 24 over 32 in the secondary text colour, then Check again and Change server. Notice.tsx is the
// shared notice for the other server-says screens, so this screen lays its own board out here.
import { Redirect, useRouter } from 'expo-router'
import { useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { useOnboarding } from '~/features/onboarding/context'
import {
  DEVICE_OFF_COPY,
  type DeviceOffVariant,
  deviceOffPageLine,
  deviceOffText,
  deviceOffVariant,
} from '~/features/onboarding/copy'
import { useServerSubmit } from '~/features/onboarding/useServerSubmit'
import { Text } from '~/ui/Text'
import { useTheme } from '~/ui/theme'
import { TvButton } from '~/ui/tv/TvButton'
import { TvFrame } from '~/ui/tv/TvFrame'

export default function DeviceOffRoute() {
  const { draft } = useOnboarding()
  const router = useRouter()
  const { c } = useTheme()
  const { busy, error, submit } = useServerSubmit()
  // While Check again moves on the draft already says `on`: keep what was shown until replaced.
  const shown = useRef<DeviceOffVariant | null>(null)
  const server = draft.server
  const variant = server
    ? deviceOffVariant(server.availability, { url: server.url, version: server.version })
    : null
  if (variant) shown.current = variant
  const v = variant ?? shown.current
  if (!server || !v) return <Redirect href="/server" />
  const text = deviceOffText(v, server.product)
  return (
    <TvFrame ground="canvas" title="" hint="" gap={0}>
      <View style={styles.notice}>
        <Text testID="device-off-reason" accessibilityRole="header" style={styles.reason}>
          {text.reason}
        </Text>
        <Text testID="device-off-fix" style={styles.fix}>
          {text.fix}
        </Text>
        {text.admin ? (
          <Text testID="device-off-page" style={[styles.page, { color: c.textSecondary }]}>
            {deviceOffPageLine(server.url, server.product)}
          </Text>
        ) : null}
        {error ? (
          <Text
            testID="device-off-error"
            accessibilityRole="alert"
            style={[styles.error, { color: c.destructive }]}
          >
            {error}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <TvButton
            testID="device-off-check"
            label={busy ? 'Checking…' : DEVICE_OFF_COPY.check}
            preferred
            onPress={() => void submit(server.url, { nav: 'replace', here: '/device-off' })}
          />
          <TvButton
            testID="device-off-back"
            label={DEVICE_OFF_COPY.back}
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
  page: { fontSize: 24, lineHeight: 32 },
  error: { fontSize: 24, lineHeight: 32, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 16, paddingTop: 24 },
})
