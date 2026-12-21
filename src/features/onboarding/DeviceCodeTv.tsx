// "Sign in with a code" at TV size (design 5.1): one code request on mount, the code large on the
// left, the QR on the right, then the poll until the trader decides. Get a new code and Change
// server sit bottom right. An approval without the required permission is revoked at once and
// never handed on. Back, Change server, expiry and unmount all end the poll.
//
// The user code, the device code, the approval link and the tokens are never logged or stored: they
// live in this component's state until `onApproved` takes the sign-in. Behaviour from the phone's
// DeviceCodePanel (docs/shared-from-mobile.md).
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AppState, BackHandler, StyleSheet, View } from 'react-native'
import {
  type DeviceAuthorization,
  type DeviceEndpoints,
  type DeviceKit,
  type DeviceSignIn,
  REQUIRED_SCOPES,
  type StartResult,
} from '~/core/auth/contract'
import { normalizeUserCode } from '~/core/auth/wire'
import { userMessage } from '~/core/http/errors'
import type { SetTimer } from '~/core/http/scheduler'
import { log } from '~/core/log/logger'
import { QrCode } from '~/ui/QrCode'
import { Text } from '~/ui/Text'
import { useTheme } from '~/ui/theme'
import { type } from '~/ui/tokens'
import { lineOf } from '~/ui/tv/box'
import { TvButton } from '~/ui/tv/TvButton'
import {
  DEVICE_COPY,
  deviceScopesLine,
  expiresInText,
  pollFailedText,
  scopesMissingText,
  startErrorText,
} from './copy'
import { type PollStatus, startDevicePoll } from './devicePoll'

const TAG = 'device-sign-in'
// The white square of the QR, in dp. The board draws it at 472, about twice the 960 x 540 dp screen;
// the app keeps its pre-v3 220 so the QR fits beside the code and under the title (review finding A).
export const DEVICE_QR_SIZE = 220

type Stage =
  | { kind: 'starting' }
  | { kind: 'start_error'; text: string; final: boolean }
  | { kind: 'polling'; authorization: DeviceAuthorization; status: PollStatus }
  | { kind: 'denied' }
  | { kind: 'expired' }
  | { kind: 'failed'; text: string; final: boolean }
  | { kind: 'scopes_missing'; text: string }
  | { kind: 'approved' }

const defaultTimer: SetTimer = (fn, ms) => {
  const h = setTimeout(fn, ms)
  return () => clearTimeout(h)
}

/** 'XXXX-XXXX' whatever the server's formatting (case, dash or space). */
function groupedCode(code: string): string {
  const c = normalizeUserCode(code)
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : code
}

function startError(r: Exclude<StartResult, { kind: 'ok' } | { kind: 'gone' }>): Stage {
  const banned = r.kind === 'failed' && r.error.kind === 'IpBanned'
  const final = banned || (r.kind === 'refused' && r.error !== 'temporarily_unavailable')
  return { kind: 'start_error', text: startErrorText(r), final }
}

export function DeviceCodeTv({
  kit,
  endpoints: given,
  onApproved,
  onChangeServer,
  onGone,
  now = Date.now,
  setTimer = defaultTimer,
}: {
  kit: DeviceKit
  /** Read once, on mount: one panel is one sign-in at one server. */
  endpoints: DeviceEndpoints
  /** Once, with an approval that holds the required permission. Nothing is stored yet. */
  onApproved: (s: DeviceSignIn) => void
  /** After the poll has stopped: nothing is sent once Change server (or Back) is pressed. */
  onChangeServer: () => void
  /** The endpoints answered 404 or HTML: the server no longer offers device sign-in. */
  onGone: () => void
  now?: () => number
  setTimer?: SetTimer
}) {
  const { c } = useTheme()
  const [endpoints] = useState(given)
  const [deviceName] = useState(() => kit.deviceName())
  const [stage, setStage] = useState<Stage>({ kind: 'starting' })
  // Each new code is a new attempt: the effect below starts it and aborts the one before.
  const [attempt, setAttempt] = useState(0)
  const [clock, setClock] = useState(now)
  const control = useRef<AbortController | null>(null)
  const resume = useRef<(() => void) | null>(null)
  // A revoke of an unwanted grant goes out before the next code is asked for.
  const revoking = useRef<Promise<void>>(Promise.resolve())

  const approved = useEffectEvent((s: DeviceSignIn) => onApproved(s))
  const gone = useEffectEvent(() => onGone())

  useEffect(() => {
    void attempt
    const ctl = new AbortController()
    control.current = ctl
    setStage({ kind: 'starting' })
    const run = async () => {
      await revoking.current
      if (ctl.signal.aborted) return
      const r = await kit.start(endpoints, { deviceName })
      if (ctl.signal.aborted) return
      if (r.kind === 'gone') {
        gone()
        return
      }
      if (r.kind !== 'ok') {
        setStage(startError(r))
        return
      }
      const authorization = r.authorization
      setStage({ kind: 'polling', authorization, status: 'waiting' })
      const loop = startDevicePoll({
        authorization,
        poll: (code) => kit.poll(endpoints, code),
        now,
        setTimer,
        signal: ctl.signal,
        onStatus: (status) =>
          setStage((st) =>
            st.kind === 'polling' && st.status !== status ? { ...st, status } : st,
          ),
      })
      resume.current = loop.resume
      const out = await loop.done
      resume.current = null
      if (ctl.signal.aborted) return
      switch (out.kind) {
        case 'approved': {
          const missing = REQUIRED_SCOPES.filter((s) => !out.tokens.scopes.includes(s))
          if (missing.length > 0) {
            // never kept: the grant is ended on the server before anything else happens
            revoking.current = kit.revoke(endpoints, out.tokens.refreshToken).catch(() => {
              log.warn(TAG, 'could not revoke a sign-in without its required permission')
            })
            setStage({ kind: 'scopes_missing', text: scopesMissingText(missing) })
            return
          }
          setStage({ kind: 'approved' })
          approved({ tokens: out.tokens, endpoints, deviceName })
          return
        }
        case 'denied':
        case 'expired':
          setStage({ kind: out.kind })
          return
        case 'refused':
          setStage({ kind: 'failed', text: pollFailedText(out), final: false })
          return
        case 'banned':
          setStage({ kind: 'failed', text: userMessage(out.error), final: true })
          return
        case 'gone':
          gone()
          return
        case 'aborted':
          return
      }
    }
    run().catch(() => {
      if (!ctl.signal.aborted) {
        log.warn(TAG, 'the device sign-in stopped')
        setStage({ kind: 'failed', text: DEVICE_COPY.unreachable, final: false })
      }
    })
    return () => {
      ctl.abort()
      resume.current = null
    }
  }, [attempt, kit, endpoints, deviceName, now, setTimer])

  // Back from the browser (a phone's approval page is not opened here, but the TV may sleep): a
  // poll that is due goes at once.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') resume.current?.()
    })
    return () => sub.remove()
  }, [])

  // The countdown ticks once a second while the code is live.
  const ticking = stage.kind === 'polling'
  useEffect(() => {
    if (!ticking) return
    setClock(now())
    const h = setInterval(() => setClock(now()), 1000)
    return () => clearInterval(h)
  }, [ticking, now])

  const restart = () => setAttempt((n) => n + 1)
  // While the approval is being saved the screen stays: leaving then would race the save.
  const changeServer = useEffectEvent(() => {
    if (stage.kind === 'approved') return
    control.current?.abort()
    onChangeServer()
  })
  // The remote's Back is Change server: the poll ends, then the server step.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      changeServer()
      return true
    })
    return () => sub.remove()
  }, [])

  // The board's secondary words (Paper text 2): the scopes line, the expiry and the status.
  const muted = [styles.small, { color: c.textSecondary }]
  const left = () => {
    switch (stage.kind) {
      case 'starting':
        return <Text tone="muted">{DEVICE_COPY.gettingCode}</Text>
      case 'polling': {
        const a = stage.authorization
        return (
          <>
            <Text style={styles.lead}>{DEVICE_COPY.open}</Text>
            <Text testID="device-link" style={styles.link}>
              {a.verificationUri}
            </Text>
            <Text style={styles.lead}>{DEVICE_COPY.enter}</Text>
            <Text testID="device-code" variant="code" numberOfLines={1} style={styles.code}>
              {groupedCode(a.userCode)}
            </Text>
          </>
        )
      }
      case 'start_error':
      case 'failed':
        return (
          <Text testID="device-error" style={{ color: c.destructive }}>
            {stage.text}
          </Text>
        )
      case 'scopes_missing':
        return (
          <Text testID="device-scopes-missing" style={{ color: c.destructive }}>
            {stage.text}
          </Text>
        )
      case 'denied':
        return (
          <Text testID="device-denied" style={{ color: c.destructive }}>
            {DEVICE_COPY.denied}
          </Text>
        )
      case 'expired':
        return (
          <Text testID="device-expired" variant="heading">
            {DEVICE_COPY.expired}
          </Text>
        )
      case 'approved':
        return <Text testID="device-status">{DEVICE_COPY.saving}</Text>
    }
  }

  const canRestart =
    stage.kind !== 'approved' &&
    stage.kind !== 'starting' &&
    !((stage.kind === 'start_error' || stage.kind === 'failed') && stage.final)

  return (
    <View testID="device-body" style={styles.body}>
      <View testID="device-columns" style={styles.columns}>
        <View testID="device-left" style={styles.left}>
          {left()}
        </View>
        {stage.kind === 'polling' ? (
          <View testID="device-right" style={styles.right}>
            <QrCode
              testID="device-qr"
              value={stage.authorization.verificationUriComplete}
              size={DEVICE_QR_SIZE}
              accessibilityLabel={DEVICE_COPY.qrLabel}
            />
          </View>
        ) : null}
      </View>
      <Text testID="device-scopes" variant="caption" style={muted}>
        {deviceScopesLine(endpoints)}
      </Text>
      <View testID="device-bottom" style={styles.bottom}>
        <Text testID="device-expiry" style={[styles.expiry, { color: c.textSecondary }]}>
          {stage.kind === 'polling'
            ? expiresInText(
                stage.authorization.receivedAt + stage.authorization.expiresInS * 1000 - clock,
              )
            : ''}
        </Text>
        {stage.kind === 'polling' ? (
          <Text testID="device-status" style={[styles.status, { color: c.textSecondary }]}>
            {stage.status === 'retrying' ? DEVICE_COPY.stillTrying : DEVICE_COPY.waiting}
          </Text>
        ) : null}
        <View testID="device-actions" style={styles.actions}>
          {canRestart ? (
            <TvButton
              // a new element on each stage, so the screen's one preferred focus lands on it
              key={`${stage.kind}-restart`}
              testID="device-restart"
              label={DEVICE_COPY.restart}
              preferred
              onPress={restart}
            />
          ) : null}
          <TvButton
            // remade on each stage too: its preferred focus is read as it is made
            key={`${stage.kind}-server`}
            testID="device-change-server"
            label={DEVICE_COPY.changeServer}
            preferred={!canRestart}
            disabled={stage.kind === 'approved'}
            // while the approval is saved it is the one control: dimmed, it still holds the focus
            focusableWhenDisabled
            onPress={() => changeServer()}
          />
        </View>
      </View>
    </View>
  )
}

// The board's colours and spacing (Paper: Code, Live light and Live dark, OpenAlgo TV v3). Monospace
// is the system's; the board's Geist Mono is not bundled in the app. The board is drawn at about
// twice the 960 x 540 dp screen, so the words keep their pre-v3 (v0.1.2) sizes, each on a 1.2 line
// (box.ts): the link at the heading size, the code in the Text code variant (review finding A), the
// lead, the expiry and the status at the body size and the scopes line at the caption size (review
// finding 2: at the board's 30 and 24 an https link's two lines ran the screen past its height).
// The link wraps and is never cut, so it can be read to type. The rows stand 16 dp apart, as before
// v3, so a wrapped status still leaves the QR its height.
const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'space-between', gap: 16 },
  columns: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 64 },
  left: { flex: 1, flexBasis: 0, gap: 16 },
  right: { alignItems: 'center', flexShrink: 0 },
  lead: { fontSize: type.body, lineHeight: lineOf(type.body) },
  link: {
    fontFamily: 'monospace',
    fontSize: type.heading,
    lineHeight: lineOf(type.heading),
    fontWeight: '500',
  },
  code: { fontFamily: 'monospace', lineHeight: lineOf(type.code), paddingTop: 16 },
  small: { fontSize: type.caption, lineHeight: lineOf(type.caption) },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 32, minHeight: 64 },
  expiry: { flexShrink: 1, fontSize: type.body, lineHeight: lineOf(type.body) },
  status: { flex: 1, fontSize: type.body, lineHeight: lineOf(type.body) },
  actions: { flexDirection: 'row', gap: 32, marginLeft: 'auto' },
})
