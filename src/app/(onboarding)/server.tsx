// First run, step 1 (design 5.1): the server address. One field, pre-filled, with the TV keyboard;
// Continue (or the keyboard's Done) reads what the server says and goes to the matching screen.
// After a sign-out the field holds the last server's address (sign-out keeps the profile, as the
// phone's server step pre-fills `draft.existing?.restOrigin`); else it starts at `http://192.168.`.
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { createProfileRepo } from '~/core/config/profile'
import { useOnboarding } from '~/features/onboarding/context'
import { COPY } from '~/features/onboarding/copy'
import { useServerSubmit } from '~/features/onboarding/useServerSubmit'
import { Text } from '~/ui/Text'
import { useTheme } from '~/ui/theme'
import { spacing } from '~/ui/tokens'
import { TvButton } from '~/ui/tv/TvButton'
import { TvFrame } from '~/ui/tv/TvFrame'
import { TvTextField } from '~/ui/tv/TvTextField'

const TITLE = 'Connect to OpenAlgo'

export default function ServerRoute() {
  const { c } = useTheme()
  const { deps } = useOnboarding()
  // null while the last address is read: the field mounts once, with its value and the focus
  const [input, setInput] = useState<string | null>(null)
  const { busy, error, setError, submit } = useServerSubmit()
  useEffect(() => {
    let live = true
    createProfileRepo(deps.kv)
      .load()
      .then((p) => p?.restOrigin ?? COPY.prefill)
      .catch(() => COPY.prefill)
      .then((value) => {
        if (live) setInput((now) => now ?? value)
      })
    return () => {
      live = false
    }
  }, [deps.kv])
  if (input === null)
    return (
      <TvFrame title={TITLE} hint="" gap={48}>
        {null}
      </TvFrame>
    )
  const go = () => {
    if (!busy) void submit(input)
  }
  return (
    <TvFrame title={TITLE} hint="" gap={48}>
      <View style={styles.form}>
        <TvTextField
          testID="server-url"
          label="Server address"
          value={input}
          preferred
          onChangeText={(next) => {
            setInput(next)
            setError(null)
          }}
          onSubmit={go}
        />
        <Text style={[styles.hint, { color: c.textSecondary }]}>{COPY.hint}</Text>
        {error ? (
          <Text
            testID="server-error"
            accessibilityRole="alert"
            style={[styles.error, { color: c.destructive }]}
          >
            {error}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <TvButton testID="server-continue" label={busy ? 'Checking…' : 'Continue'} onPress={go} />
        </View>
      </View>
    </TvFrame>
  )
}

// The board's form: 1120 wide, 16 between its parts, 32 above the action (Paper: Server form, Actions).
const styles = StyleSheet.create({
  form: { width: 1120, gap: spacing.md },
  hint: { fontSize: 24, lineHeight: 32 },
  error: { fontSize: 24, lineHeight: 32, fontWeight: '500' },
  actions: { flexDirection: 'row', paddingTop: spacing.xl },
})
