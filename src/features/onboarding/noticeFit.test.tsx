// The four notice screens (device-off, desktop-not-yet, not-ready and update) fit the 960 x 540 dp
// screen (review finding 1 on the v3 restyle). They took the Paper Notice board's text sizes: the
// reason at 48 over 56, the fix at 30 over 40, the admin line and the error at 24 over 32. The board
// is drawn at about twice the screen, so device-off's "turned off" screen, which every new server
// starts on, with its admin line and an error after Check again, needed about 528 of the 486 dp
// content height: the buttons and the focus ring of Check again were cut off at the foot.
// Jest lays nothing out, so these measure each screen as the TV lays it out: the content box
// (src/ui/tv/box.ts), the styles the screen is drawn with, and the words in Roboto
// (test/helpers/textWidth.ts). Each screen is measured in its fullest state: every line it can show
// at once (each variant's words), the longest error a Check again can show, and the focused button
// grown to 1.05 (design 5.0).
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import type { ComponentType } from 'react'
import { StyleSheet } from 'react-native'
import DesktopNotYetRoute from '~/app/(onboarding)/desktop-not-yet'
import DeviceOffRoute from '~/app/(onboarding)/device-off'
import NotReadyRoute from '~/app/(onboarding)/not-ready'
import UpdateRoute from '~/app/(onboarding)/update'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { SERVER_PRODUCTS } from '~/core/config/product'
import { ApiError, userMessage } from '~/core/http/errors'
import { ThemeProvider } from '~/ui/theme'
import { focus, spacing, type } from '~/ui/tokens'
import { CONTENT, lineOf } from '~/ui/tv/box'
import { scriptedFetch } from '../../../test/helpers/fakeFetch'
import { memoryKV } from '../../../test/helpers/memoryKV'
import { linesAt, textWidthAtMost } from '../../../test/helpers/textWidth'
import { type Draft, OnboardingProvider } from './context'
import {
  COPY,
  DESKTOP_COPY,
  DEVICE_OFF_COPY,
  type DeviceOffVariant,
  desktopNotYetFix,
  deviceOffPageLine,
  deviceOffText,
  NOT_READY_COPY,
  UPDATE_COPY,
  type UrlError,
  updateVersionText,
  urlErrorText,
} from './copy'

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }),
  Redirect: () => null,
}))

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>
const look = (id: string) => flat(screen.getByTestId(id))
const n = (v: unknown) => Number(v ?? 0)
const side = (s: Record<string, unknown>, edge: 'Left' | 'Right', what: 'margin' | 'padding') =>
  n(s[`${what}${edge}`] ?? s[`${what}Horizontal`] ?? s[what])
const top = (s: Record<string, unknown>, what: 'margin' | 'padding') =>
  n(s[`${what}Top`] ?? s[`${what}Vertical`] ?? s[what])
const bottom = (s: Record<string, unknown>, what: 'margin' | 'padding') =>
  n(s[`${what}Bottom`] ?? s[`${what}Vertical`] ?? s[what])
/** A text's line height: the one its style sets (every line measured here sets one). */
const line = (s: Record<string, unknown>) => {
  expect(s.lineHeight).toEqual(expect.any(Number))
  return n(s.lineHeight)
}
/**
 * The width a line has to break in. A medium or semibold line is measured a tenth wider than
 * Roboto Regular (the widths the table has), so a line this says fits does fit.
 */
const roomFor = (s: Record<string, unknown>, width: number) =>
  Number(s.fontWeight ?? 400) >= 500 ? width / 1.1 : width
/** A text's height in a box `width` dp wide: its lines, its padding and its margins. */
const tall = (text: string, s: Record<string, unknown>, width: number) =>
  linesAt(text, n(s.fontSize), roomFor(s, width)) * line(s) +
  top(s, 'padding') +
  bottom(s, 'padding') +
  top(s, 'margin') +
  bottom(s, 'margin')

const ORIGIN = 'http://192.168.1.6:5000'
const HOST = '192.168.1.6:5000'

/** Every reason the address rules give: a reason added to UrlError must be added here. */
const REASONS: Record<UrlError, null> = {
  cleartext_public: null,
  dev_host_in_release: null,
  empty: null,
  invalid: null,
  has_credentials: null,
  wrong_scheme: null,
}
/**
 * Every error line Check again can show (it runs the server step again on the saved address): the
 * address rules' lines, the server step's own (the server copy's lines but its pre-fill and its
 * hint), and a banned IP's (flow.ts shows `userMessage` for it).
 */
const ERRORS: readonly string[] = [
  ...(Object.keys(REASONS) as UrlError[]).map(urlErrorText),
  ...Object.entries(COPY)
    .filter(([key]) => key !== 'prefill' && key !== 'hint')
    .map(([, text]) => text),
  userMessage(new ApiError({ kind: 'IpBanned', status: 403, endpoint: '/auth/app-info' })),
]

/** Every device-off variant: a kind added to DeviceOffVariant must be added here. */
const VARIANTS: Record<DeviceOffVariant['kind'], DeviceOffVariant> = {
  turned_off: { kind: 'turned_off' },
  not_ready: { kind: 'not_ready' },
  off_other: { kind: 'off_other' },
  version: { kind: 'version' },
  scopes: { kind: 'scopes' },
  address_mismatch: { kind: 'address_mismatch', host: HOST },
  missing: { kind: 'missing', version: '2.0.3.8', host: HOST },
}

/** A part of the notice above its error: a text's test id, or a column of texts with its own id. */
type Block = string | { group: string; ids: readonly string[] }

type Case = {
  prefix: string
  Route: ComponentType
  /** The draft the screen opens on: its fullest state. */
  draft: Draft
  check: string
  back: string
  /** The notice's parts above the error, top to bottom. */
  blocks: readonly Block[]
  /**
   * Every set of words the screen can show in those parts at once, by test id (the rendered
   * screen's among them); a text left out of a set is not shown in it.
   */
  fillings: readonly Record<string, string>[]
}

const CASES: readonly Case[] = [
  {
    prefix: 'device-off',
    Route: DeviceOffRoute,
    // the variant every new server starts on, with its admin line
    draft: {
      server: {
        url: ORIGIN,
        host: HOST,
        availability: { kind: 'off', reason: 'turned_off' },
        product: 'web',
        version: '2.0.3.8',
      },
    },
    check: DEVICE_OFF_COPY.check,
    back: DEVICE_OFF_COPY.back,
    blocks: ['device-off-reason', 'device-off-fix', 'device-off-page'],
    fillings: SERVER_PRODUCTS.flatMap((product) =>
      Object.values(VARIANTS).map((v) => {
        const text = deviceOffText(v, product)
        return {
          'device-off-reason': text.reason,
          'device-off-fix': text.fix,
          ...(text.admin ? { 'device-off-page': deviceOffPageLine(ORIGIN, product) } : {}),
        }
      }),
    ),
  },
  {
    prefix: 'desktop-not-yet',
    Route: DesktopNotYetRoute,
    draft: {
      server: {
        url: ORIGIN,
        host: HOST,
        availability: { kind: 'absent' },
        product: 'desktop',
        version: '1.0.11',
      },
    },
    check: DESKTOP_COPY.check,
    back: DESKTOP_COPY.back,
    blocks: ['desktop-not-yet-reason', 'desktop-not-yet-fix'],
    fillings: ['1.0.11', null].map((version) => ({
      'desktop-not-yet-reason': DESKTOP_COPY.reason,
      'desktop-not-yet-fix': desktopNotYetFix(version),
    })),
  },
  {
    prefix: 'not-ready',
    Route: NotReadyRoute,
    draft: {
      server: {
        url: ORIGIN,
        host: HOST,
        availability: { kind: 'off', reason: 'server_not_ready' },
        product: 'web',
        version: '2.0.3.8',
      },
    },
    check: NOT_READY_COPY.check,
    back: NOT_READY_COPY.back,
    blocks: ['not-ready-reason', 'not-ready-fix'],
    fillings: SERVER_PRODUCTS.map((product) => {
      const text = deviceOffText({ kind: 'not_ready' }, product)
      return { 'not-ready-reason': text.reason, 'not-ready-fix': text.fix }
    }),
  },
  {
    prefix: 'update',
    Route: UpdateRoute,
    draft: {
      server: {
        url: ORIGIN,
        host: HOST,
        availability: { kind: 'absent' },
        product: 'web',
        version: '2.0.2.0',
      },
    },
    check: UPDATE_COPY.check,
    back: UPDATE_COPY.back,
    blocks: [
      'update-reason',
      'update-fix',
      { group: 'update-extra', ids: ['update-native', 'update-docker'] },
    ],
    fillings: ['2.0.2.0', null].map((version) => ({
      'update-reason': UPDATE_COPY.floor,
      'update-fix': updateVersionText(version),
      'update-native': UPDATE_COPY.native,
      'update-docker': UPDATE_COPY.docker,
    })),
  },
]

beforeEach(() => usePrefs.setState(PREFS_DEFAULTS))

describe.each(CASES)('the $prefix screen fits the 960 x 540 dp screen', (c) => {
  const ids = c.blocks.flatMap((b) => (typeof b === 'string' ? [b] : b.ids))

  /** The screen with every line it can show at once and an error after Check again. */
  const showFullest = async () => {
    await render(
      <ThemeProvider>
        <OnboardingProvider
          deps={{
            // no route answers: Check again cannot reach the server and says so
            fetch: scriptedFetch({}),
            allowDevHosts: false,
            kv: memoryKV(),
            uuid: () => 'u-1',
          }}
          initial={c.draft}
        >
          <c.Route />
        </OnboardingProvider>
      </ThemeProvider>,
    )
    await act(async () => {})
    await fireEvent.press(screen.getByTestId(`${c.prefix}-check`))
    await screen.findByTestId(`${c.prefix}-error`)
    // the submit's last state update (busy off) lands inside this test, not the next one
    await screen.findByText(c.check)
    // every part is shown, in the order measured, and nothing else: the parts, the error, the buttons
    const notice = screen.getByTestId(`${c.prefix}-notice`)
    expect(
      notice.children.map((child) => (child as { props: { testID?: string } }).props.testID),
    ).toEqual([
      ...c.blocks.map((b) => (typeof b === 'string' ? b : b.group)),
      `${c.prefix}-error`,
      `${c.prefix}-actions`,
    ])
    // the rendered words are one of the sets measured
    const shown = Object.fromEntries(
      ids.map((id) => [id, String(screen.getByTestId(id).props.children)]),
    )
    expect(c.fillings).toContainEqual(shown)
    expect(screen.queryByTestId('tv-hint')).toBeNull()
  }

  /** The notice's box across the content box: its left edge and its width. */
  const noticeBox = () => {
    expect(CONTENT).toEqual({ width: 864, height: 486 })
    expect(look('tv-frame')).toMatchObject({
      paddingHorizontal: spacing.safeX,
      paddingVertical: spacing.safeY,
    })
    const body = look('tv-frame-body')
    expect(body.flexDirection ?? 'column').toBe('column')
    expect(body.alignItems ?? 'stretch').toBe('stretch')
    const s = look(`${c.prefix}-notice`)
    const left = side(s, 'Left', 'margin')
    let width = CONTENT.width - left - side(s, 'Right', 'margin')
    if (typeof s.width === 'number') width = s.width
    else expect(s.width ?? '100%').toBe('100%')
    if (typeof s.maxWidth === 'number') width = Math.min(width, s.maxWidth)
    if (typeof s.minWidth === 'number') width = Math.max(width, s.minWidth)
    return {
      style: s,
      left: left + side(s, 'Left', 'padding'),
      width: width - side(s, 'Left', 'padding') - side(s, 'Right', 'padding'),
    }
  }

  /** A TvButton's box: its words at the size they are drawn at, its padding and its ring. */
  const button = (id: string, label: string) => {
    const pill = look(id)
    // a label not on the screen now (Checking…) is drawn as Check again's words are
    const words = flat(screen.queryByText(label) ?? screen.getByText(c.check))
    const size = n(words.fontSize)
    return {
      width:
        textWidthAtMost(label, size) +
        side(pill, 'Left', 'padding') +
        side(pill, 'Right', 'padding') +
        2 * n(pill.borderWidth),
      height:
        n(words.lineHeight ?? lineOf(size)) +
        top(pill, 'padding') +
        bottom(pill, 'padding') +
        2 * n(pill.borderWidth),
    }
  }

  test('every line it can show, the longest error and the focused button stack inside the 486 dp content box', async () => {
    await showFullest()
    const box = noticeBox()
    const gap = n(box.style.gap)

    // a title on the frame, when there is one, and the frame's gap below it
    const titleEl = screen.queryByTestId('tv-frame-title')
    const title = titleEl
      ? tall(String(titleEl.props.children), flat(titleEl), CONTENT.width) + n(look('tv-frame').gap)
      : 0

    // the error: the longest line Check again can show, at the error's size
    const errStyle = look(`${c.prefix}-error`)
    expect(n(errStyle.fontSize)).toBeGreaterThanOrEqual(type.caption)
    const error = Math.max(...ERRORS.map((text) => tall(text, errStyle, box.width)))

    // the buttons: the taller pill grown to 1.05 when focused (design 5.0), below the row's padding
    const actions = look(`${c.prefix}-actions`)
    const pills = [button(`${c.prefix}-check`, c.check), button(`${c.prefix}-back`, c.back)]
    const row =
      top(actions, 'padding') +
      bottom(actions, 'padding') +
      Math.max(...pills.map((p) => p.height)) * focus.scale

    let worst = { used: 0, filling: {} as Record<string, string> }
    for (const filling of c.fillings) {
      let parts = 2 // the error and the buttons
      let text = 0
      for (const b of c.blocks) {
        if (typeof b === 'string') {
          const words = filling[b]
          if (words === undefined) continue
          const s = look(b)
          expect(n(s.fontSize)).toBeGreaterThanOrEqual(type.caption)
          text += tall(words, s, box.width)
          parts += 1
        } else {
          const shown = b.ids.filter((id) => filling[id] !== undefined)
          if (shown.length === 0) continue
          const g = look(b.group)
          text +=
            top(g, 'padding') +
            bottom(g, 'padding') +
            (shown.length - 1) * n(g.gap) +
            shown.reduce((sum, id) => {
              const s = look(id)
              expect(n(s.fontSize)).toBeGreaterThanOrEqual(type.caption)
              return sum + tall(filling[id] ?? '', s, box.width)
            }, 0)
          parts += 1
        }
      }
      const used =
        title +
        top(box.style, 'padding') +
        text +
        error +
        row +
        (parts - 1) * gap +
        bottom(box.style, 'padding')
      if (used > worst.used) worst = { used, filling }
    }

    expect({
      used: Math.ceil(worst.used),
      room: CONTENT.height,
      fits: worst.used <= CONTENT.height,
      filling: worst.filling,
    }).toEqual({ used: Math.ceil(worst.used), room: 486, fits: true, filling: worst.filling })
  })

  test('each word of every line fits across the content box, and the buttons, the focused one grown to 1.05, lie inside it', async () => {
    await showFullest()
    const box = noticeBox()

    // a word wider than the room would be broken in two
    const errStyle = look(`${c.prefix}-error`)
    const lines = [
      ...ERRORS.map((text) => ({ text, s: errStyle })),
      ...c.fillings.flatMap((f) => Object.entries(f).map(([id, text]) => ({ text, s: look(id) }))),
    ]
    const broken = lines.flatMap(({ text, s }) =>
      text
        .split(' ')
        .filter((word) => textWidthAtMost(word, n(s.fontSize)) > roomFor(s, box.width)),
    )
    expect(broken).toEqual([])

    // the two buttons side by side from the notice's left edge, the wider one grown to 1.05 about
    // its centre; the grow's left half may lie in the 48 dp safe margin, which the frame shows
    for (const label of [c.check, 'Checking…']) {
      const check = button(`${c.prefix}-check`, label)
      const back = button(`${c.prefix}-back`, c.back)
      const row = check.width + n(look(`${c.prefix}-actions`).gap) + back.width
      const grow = Math.max(check.width, back.width) * (focus.scale - 1)
      const right = box.left + row + grow
      expect({ label, right: Math.ceil(right), fits: right <= CONTENT.width }).toEqual({
        label,
        right: Math.ceil(right),
        fits: true,
      })
    }
  })
})
