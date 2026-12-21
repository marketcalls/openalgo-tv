// Settings (design 5.5, as far as the sign-in milestone goes): the server, its version (as the
// server names it when Settings opens, task 11a), this app's version, the theme and Sign out. Sign
// out asks first (Cancel has the focus, and Back cancels, wherever the focus is; while the sign-out
// runs Back waits for it, final review),
// then signs this TV out on OpenAlgo, deletes its tokens and opens the server address step; when
// OpenAlgo could not be told (ruling R3) the tokens are deleted all the same and the screen says
// so, with the device's name for the web's Connected devices page, before the server step. The
// sign-out goes through the app group's own services (ruling M2-R5), so the server's answer to its
// own revoke never sends the TV to the server step a second time.
//
// Task 10 (rulings M2-R12, M2-R18; design 5.5): the chart's setup, only where chart sync applies.
// - Chart setup: chart sync's status in words (the phone's sentences, "TV" for "phone"), then when
//   the TV last synced it ("Synced at 4:42 pm"), or, with the TV's own changes on the chart, what
//   they were made over ("Changes made on this TV, based on OpenAlgo web's setup of 4:42 pm").
// - Sync now (not where chart sync is off, for a device without Charts, or for an app too old for
//   the web's setup: nothing there to bring, fix round 1, finding 2): the TV's changes go and the
//   chart is built again over the web's setup, or stay where chart sync finds none (tvDesk.ts); it
//   reads "Syncing…" until that has run (at most SYNC_NOW_WAIT_MS), and a press meanwhile starts
//   nothing more.
// - Left out on this TV: the studies the chart left out (the phone's sheet sentences, on the chart
//   that has each), how many of the web layout's charts show (over the web's layout only, as on the
//   chart's sync line: a layout the TV picked shows what it shows), and the drawings that stayed on
//   the web. Only when there is something to say.
// Every control is a pill with the app's large ring, and one hint line at the bottom says what the
// keys do where the focus is (design 5.0). The rows sit in a list that scrolls to the focus.
//
// The look is the v3 Settings boards (Paper: "Settings / Live dark" a6Q8 and "Settings / Live
// light" a6QQ with their Sync now, Syncing, Sign out, Confirm, Signing out, Sign-out failed and
// Unreachable boards, OpenAlgo TV v3; component TvSettingsScreen), in the app's own dp sizes:
// the screen on the canvas; each row's label in the secondary text colour and its value in the
// text colour (the server address and the versions in the monospace role), a line-coloured rule
// under each row; the pills fill with the surface at rest and the raised ground when focused,
// edged in the line colour, their words 500 at rest and 600 focused, Sign out's in the loss
// colour, all with the accent ring; the sync time and the left-out lines in the secondary text;
// the error in the loss colour at 500; the confirm question at 500; the notice's Continue is the
// ink pill (its words on-ink, 600); and the hint line's keys bold in the text colour, the actions
// in the secondary and the dots in the tertiary.
import { useRouter } from 'expo-router'
import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { BackHandler, ScrollView, Text as Span, StyleSheet, View } from 'react-native'
import { useChartSync, useChartSyncState } from '~/core/chartsync/contract'
import { usePrefs } from '~/core/config/prefs'
import { log } from '~/core/log/logger'
import { useServices } from '~/core/services/services'
import { useSignedInState } from '~/features/account/context'
import { SETTINGS_COPY, SETTINGS_HINT, SETTINGS_SIGNING_OUT } from '~/features/account/copy'
import { signOut } from '~/features/account/signOut'
import {
  CHART_COPY,
  droppedLine,
  statusLine,
  symbolLabel,
  syncNowOffered,
} from '~/features/chart/copy'
import { useGridStore } from '~/features/chart/gridStore'
import { syncNowFromWeb } from '~/features/chart/tvDesk'
import { Text } from '~/ui/Text'
import { useTheme } from '~/ui/theme'
import { spacing } from '~/ui/tokens'
import { Focusable } from '~/ui/tv/Focusable'
import { Screen } from '~/ui/tv/Screen'
import { tokens } from '~/ui/v3-tokens'
import pkg from '../../../package.json'

const APP_VERSION: string = pkg.version

/** Where the focus is, for the hint line. */
type Spot = 'theme' | 'syncNow' | 'signOut' | 'cancel' | 'confirm'

/** The palette's colours the screen reads (the theme's `c`). */
type Colors = ReturnType<typeof useTheme>['c']

/** A value that is a version number reads in the monospace role, as the board sets it. */
const startsWithDigit = (v: string) => v.charAt(0) >= '0' && v.charAt(0) <= '9'

/**
 * The hint line's words, as the board's TvHint sets them: parts separated by a tertiary " · ",
 * each part split at its first ": " so the key before the colon is bold in the text colour and the
 * action after it in the secondary. The words are the string's own; only their colours differ.
 * The spans are plain React Native Text, so they keep the line's caption size.
 */
function hintWords(text: string, c: Colors) {
  return text.split(' · ').map((part, i) => {
    const at = part.indexOf(': ')
    const key = at > 0 ? part.slice(0, at + 1) : ''
    const rest = at > 0 ? part.slice(at + 1) : part
    return (
      <Fragment key={part}>
        {i > 0 ? <Span style={{ color: c.mutedForeground }}>{' · '}</Span> : null}
        {key !== '' ? <Span style={{ color: c.foreground, fontWeight: '600' }}>{key}</Span> : null}
        <Span style={{ color: c.textSecondary }}>{rest}</Span>
      </Fragment>
    )
  })
}

function Row({
  id,
  label,
  value,
  mono = false,
}: {
  id: string
  label: string
  value: string
  mono?: boolean
}) {
  const { c } = useTheme()
  return (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <Text style={[styles.label, { color: c.textSecondary }]}>{label}</Text>
      <Text testID={id} style={mono ? styles.mono : null}>
        {value}
      </Text>
    </View>
  )
}

/**
 * A button of Settings: a pill that fills with the v3 surface at rest (it sits on the canvas) and
 * the raised ground when focused, edged in the line colour, with the accent ring when focused (the
 * board's TvButton on the canvas). Its words are the text colour (the loss colour for `danger`),
 * 500 at rest and 600 focused; `primary` is the ink pill, its words on-ink at 600. Its preferred
 * flag follows the screen, as Focusable's does.
 */
function Pill({
  testID,
  label,
  preferred = false,
  disabled = false,
  danger = false,
  primary = false,
  onFocus,
  onBlur,
  onPress,
}: {
  testID: string
  label: string
  preferred?: boolean
  disabled?: boolean
  danger?: boolean
  primary?: boolean
  onFocus?: () => void
  onBlur?: () => void
  onPress: () => void
}) {
  const { c } = useTheme()
  const [focused, setFocused] = useState(false)
  return (
    <Focusable
      testID={testID}
      preferred={preferred}
      disabled={disabled}
      onFocus={() => {
        setFocused(true)
        onFocus?.()
      }}
      onBlur={() => {
        setFocused(false)
        onBlur?.()
      }}
      onPress={onPress}
      restBorderColor={primary ? c.primary : c.border}
      ringColor={c.ring}
      style={[
        styles.pill,
        { backgroundColor: primary ? c.primary : focused ? c.secondary : c.card },
      ]}
    >
      <Text
        style={{
          color: primary ? c.primaryForeground : danger ? c.destructive : c.foreground,
          fontWeight: primary || focused ? '600' : '500',
        }}
      >
        {label}
      </Text>
    </Focusable>
  )
}

export default function SettingsRoute() {
  const router = useRouter()
  const { c, scheme } = useTheme()
  /** The board's ground: the canvas, under the rows and the pills' surface. */
  const canvas = tokens.roles[scheme].canvas
  const services = useServices()
  const { profile, markWiped } = useSignedInState()
  const theme = usePrefs((s) => s.theme)
  const setPrefs = usePrefs((s) => s.setPrefs)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** The device's name, once the server could not be told and the tokens are deleted. */
  const [unreachable, setUnreachable] = useState<string | null>(null)
  /** Sign out was selected: the confirm shows in its place. */
  const [confirming, setConfirming] = useState(false)
  /** A Cancel took the confirm (and the focus) away: Sign out takes the focus back. */
  const [signOutFocus, setSignOutFocus] = useState(false)
  /** Sync now went while it had the focus: the theme takes it, made again as preferred. */
  const [themeFocus, setThemeFocus] = useState(0)
  const [spot, setSpot] = useState<Spot>('theme')
  const running = useRef(false)

  // ── OpenAlgo's version (task 11a) ──
  // As the server names it now: a TV signed in before the sign-in read app-info, or whose read then
  // failed, kept none, and a server upgraded since names another. "Unknown" only once the server
  // named none; until it answers, the version kept, or "Checking…" where none was.
  const [version, setVersion] = useState<{ v: string | null; asked: boolean }>(() => ({
    v: services.profile.get().serverVersion,
    asked: false,
  }))
  useEffect(() => {
    let live = true
    void services.serverVersion().then((v) => {
      if (live) setVersion({ v, asked: true })
    })
    return () => {
      live = false
    }
  }, [services])

  // ── the chart's setup (task 10) ──
  const sync = useChartSync()
  const state = useChartSyncState()
  const status = state?.status ?? null
  const line = statusLine(status)
  const showSync = line !== null && syncNowOffered(status)
  const [syncing, setSyncing] = useState(false)
  const mounted = useRef(true)
  useEffect(
    () => () => {
      mounted.current = false
    },
    [],
  )
  const runSync = () => {
    if (syncing) return
    setSyncing(true)
    void syncNowFromWeb(sync, services.storage).finally(() => {
      if (mounted.current) setSyncing(false)
    })
  }
  // Sync now going while it has the focus (chart sync off after a sync) never leaves it nowhere.
  const syncFocused = useRef(false)
  useEffect(() => {
    if (showSync || !syncFocused.current) return
    syncFocused.current = false
    setThemeFocus((n) => n + 1)
  }, [showSync])
  const now = Date.now()
  const when =
    state?.tv != null
      ? SETTINGS_COPY.tvChanges(state.tv.at, now)
      : status?.kind === 'synced' && status.asOf === null && state?.syncedAt != null
        ? SETTINGS_COPY.syncedAt(state.syncedAt, now)
        : null
  const panes = useGridStore((s) => s.panes)
  const dropped = useGridStore((s) => s.dropped)
  /** A layout the TV picked shows what it shows: the web layout's count is not said (final review). */
  const tvLayout = useGridStore((s) => s.tvLayout)
  const report = state?.report
  // each line once: the same study left out twice on one chart is said once
  const leftOut = [
    ...new Set(
      line === null
        ? []
        : [
            ...dropped.map((d) => {
              const skipped =
                d.file === undefined
                  ? undefined
                  : report?.skippedModules.find((m) => m.file === d.file)
              const pane = panes[d.pane]
              return SETTINGS_COPY.droppedOn(
                droppedLine({ ...d, ...(skipped ? { skipped } : {}) }),
                pane === undefined ? d.pane : symbolLabel(pane.symbol),
              )
            }),
            ...(tvLayout === 'web' &&
            report !== undefined &&
            report.panesShown > 0 &&
            report.panesOnWeb > report.panesShown
              ? [CHART_COPY.capped(report.panesShown, report.panesOnWeb)]
              : []),
            ...(report !== undefined && report.drawingsLeftOnWeb > 0
              ? [SETTINGS_COPY.leftOnWeb(report.drawingsLeftOnWeb)]
              : []),
          ],
    ),
  ]

  const cancel = useCallback(() => {
    setConfirming(false)
    setError(null)
    setSignOutFocus(true)
  }, [])

  // Back on the confirm is Cancel, wherever the focus is. While the sign-out runs, Back waits for
  // it (the revoke's few seconds at most): leaving Settings then would let it go on out of sight
  // to the server step, and with OpenAlgo unreachable its notice, which names the device to remove
  // on the web, would never show (final review). The hint says so.
  const busyRef = useRef(busy)
  busyRef.current = busy
  useEffect(() => {
    if (!confirming) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busyRef.current) cancel()
      return true
    })
    return () => sub.remove()
  }, [confirming, cancel])

  // The tokens are gone while the notice shows: Back does what Continue does, so no path leads
  // back into the app group.
  const noticeShown = unreachable !== null
  useEffect(() => {
    if (!noticeShown) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.replace('/server')
      return true
    })
    return () => sub.remove()
  }, [noticeShown, router])

  const run = async () => {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError(null)
    try {
      const r = await signOut(services)
      markWiped()
      if (r === 'unreachable') {
        setUnreachable(profile.auth.deviceName)
        setBusy(false)
        return
      }
      router.replace('/server')
    } catch (e) {
      log.warn('account', 'sign-out failed', e)
      setError(SETTINGS_COPY.failed)
      setBusy(false)
    } finally {
      running.current = false
    }
  }

  // What the keys do where the focus is: with the confirm open, Back keeps the TV signed in
  // wherever the focus is; while the sign-out runs, it is what happens (final review).
  const hint = busy
    ? SETTINGS_SIGNING_OUT
    : spot === 'syncNow' && syncing
      ? confirming
        ? SETTINGS_HINT.syncingConfirming
        : SETTINGS_HINT.syncing
      : confirming && spot === 'theme'
        ? SETTINGS_HINT.themeConfirming
        : confirming && spot === 'syncNow'
          ? SETTINGS_HINT.syncNowConfirming
          : SETTINGS_HINT[spot]

  const openalgoVersion =
    version.v ?? (version.asked ? SETTINGS_COPY.unknown : SETTINGS_COPY.checking)
  /** A row's label, the sync time and the left-out lines: the secondary text colour. */
  const label = { color: c.textSecondary }
  /** The rule under a row: the line colour. */
  const rule = { borderBottomColor: c.border }

  if (unreachable !== null) {
    return (
      <Screen title={SETTINGS_COPY.title} background={canvas}>
        <Text testID="settings-unreachable" accessibilityRole="alert">
          {SETTINGS_COPY.revokeFailed(unreachable)}
        </Text>
        <View style={styles.actions}>
          <Pill
            testID="settings-continue"
            label={SETTINGS_COPY.continue}
            preferred
            primary
            onPress={() => router.replace('/server')}
          />
        </View>
        <View style={styles.fill} />
        <Text
          testID="settings-hint"
          variant="caption"
          numberOfLines={1}
          style={{ color: c.textSecondary }}
        >
          {hintWords(SETTINGS_HINT.continue, c)}
        </Text>
      </Screen>
    )
  }

  return (
    <Screen title={SETTINGS_COPY.title} background={canvas}>
      <ScrollView style={styles.fill} contentContainerStyle={styles.list}>
        <Row id="settings-server" label={SETTINGS_COPY.server} value={profile.restOrigin} mono />
        <Row
          id="settings-openalgo"
          label={SETTINGS_COPY.openalgo}
          value={openalgoVersion}
          mono={startsWithDigit(openalgoVersion)}
        />
        <Row id="settings-app" label={SETTINGS_COPY.app} value={APP_VERSION} mono />
        <View style={[styles.row, rule]}>
          <Text style={[styles.label, label]}>{SETTINGS_COPY.theme}</Text>
          <Pill
            key={`theme:${themeFocus}`}
            testID="settings-theme"
            label={theme === 'dark' ? 'Dark' : 'Light'}
            preferred={(!confirming && !signOutFocus) || themeFocus > 0}
            onFocus={() => setSpot('theme')}
            onPress={() => setPrefs({ theme: theme === 'dark' ? 'light' : 'dark' })}
          />
        </View>
        {line === null ? null : (
          <View style={[styles.row, styles.top, rule]}>
            <Text style={[styles.label, label]}>{SETTINGS_COPY.chartSetup}</Text>
            <View style={styles.value}>
              <Text testID="settings-chart-setup">{line}</Text>
              {when === null ? null : (
                <Text testID="settings-chart-when" variant="caption" style={label}>
                  {when}
                </Text>
              )}
              {showSync ? (
                <View style={styles.inline}>
                  <Pill
                    testID="settings-sync-now"
                    label={syncing ? SETTINGS_COPY.syncing : SETTINGS_COPY.syncNow}
                    onFocus={() => {
                      syncFocused.current = true
                      setSpot('syncNow')
                    }}
                    onBlur={() => {
                      syncFocused.current = false
                    }}
                    onPress={runSync}
                  />
                </View>
              ) : null}
            </View>
          </View>
        )}
        {leftOut.length === 0 ? null : (
          <View style={[styles.row, styles.top, rule]}>
            <Text testID="settings-left-out-title" style={[styles.label, label]}>
              {SETTINGS_COPY.leftOut}
            </Text>
            <View style={styles.value}>
              {leftOut.map((text, i) => (
                <Text key={text} testID={`settings-left-out-${i}`} variant="caption" style={label}>
                  {text}
                </Text>
              ))}
            </View>
          </View>
        )}
        {error ? (
          <Text
            testID="settings-error"
            accessibilityRole="alert"
            style={[styles.line, styles.strong, { color: c.destructive }]}
          >
            {error}
          </Text>
        ) : null}
        {confirming ? (
          <>
            <Text testID="settings-confirm" style={[styles.line, styles.strong]}>
              {SETTINGS_COPY.confirm}
            </Text>
            <View style={styles.actions}>
              <Pill
                testID="settings-cancel"
                label={SETTINGS_COPY.cancel}
                preferred
                disabled={busy}
                onFocus={() => setSpot('cancel')}
                onPress={cancel}
              />
              <Pill
                testID="settings-confirm-sign-out"
                label={busy ? SETTINGS_COPY.signingOut : SETTINGS_COPY.signOut}
                danger
                disabled={busy}
                onFocus={() => setSpot('confirm')}
                onPress={() => void run()}
              />
            </View>
          </>
        ) : (
          <View style={styles.actions}>
            <Pill
              testID="settings-sign-out"
              label={SETTINGS_COPY.signOut}
              danger
              preferred={signOutFocus}
              onFocus={() => setSpot('signOut')}
              onPress={() => setConfirming(true)}
            />
          </View>
        )}
      </ScrollView>
      <Text
        testID="settings-hint"
        variant="caption"
        numberOfLines={1}
        style={{ color: c.textSecondary }}
      >
        {hintWords(hint, c)}
      </Text>
    </Screen>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // the focus grow (1.05) of a pill at the list's edge is never cut
  list: { paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  // a rule in the line colour under each row, as the board draws them
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  top: { alignItems: 'flex-start' },
  label: { width: 280 },
  mono: { fontFamily: 'monospace' },
  strong: { fontWeight: '500' },
  value: { flex: 1, gap: spacing.xs },
  inline: { flexDirection: 'row', marginTop: spacing.xs },
  line: { marginTop: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  pill: {
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
