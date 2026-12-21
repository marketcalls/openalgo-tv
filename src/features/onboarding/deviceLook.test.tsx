// The device-code screen's look (Paper: "Code / Live light" a6OQ and "Code / Live dark" a6N6, OpenAlgo
// TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The colours are the literal values read from the file's
// computed styles: the canvas, the title, the lead and link and code, the secondary line, the two
// pills and the focus ring. The board is drawn at about twice the 960 x 540 dp screen, so its sizes
// are not the app's (review findings A and 2 on the v3 restyle): the title, the lead, the link, the
// code, the QR and the small lines keep their pre-v3 sizes (v0.1.2), and the tests at the foot
// measure that the screen fits.
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import DeviceRoute from '~/app/(onboarding)/device'
import {
  type DeviceAvailability,
  type DeviceEndpoints,
  type DeviceKit,
  DeviceKitContext,
} from '~/core/auth/contract'
import { createDeviceKit } from '~/core/auth/kit'
import { asyncStorageKV } from '~/core/config/bindings'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { type Scheme, ThemeProvider } from '~/ui/theme'
import { focus } from '~/ui/tokens'
import { CONTENT, lineOf } from '~/ui/tv/box'
import { fakeDeviceAuth } from '../../../test/helpers/fakeDeviceAuth'
import { fakeSockets } from '../../../test/helpers/fakeSocket'
import { memoryKV } from '../../../test/helpers/memoryKV'
import { linesAt, monoWidth, textWidth, textWidthAtMost } from '../../../test/helpers/textWidth'
import { type Draft, OnboardingProvider } from './context'
import { DEVICE_COPY, expiresInText } from './copy'

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), dismissTo: jest.fn(), push: jest.fn() }),
  Redirect: () => null,
}))

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

// The Paper values, per look (the file's tokens, hex as the screen reads them)
const PAPER = {
  light: {
    canvas: '#f5f5f5',
    text: '#0f0f0f',
    text2: '#525252',
    surface: '#ffffff',
    line: '#e3e3e3',
    raised: '#f6f6f6',
    accent: '#c003a0',
    loss: '#cd1622',
  },
  dark: {
    canvas: '#040404',
    text: '#f3f3f3',
    text2: '#ababab',
    surface: '#0a0a0a',
    line: '#1e1e1e',
    raised: '#131313',
    accent: '#f94ad3',
    loss: '#ff5e5e',
  },
} as const

const ORIGIN = 'http://192.168.1.6:5000'
// A server on an https domain (review finding 2 on the v3 restyle): its approval link is 66
// characters, two lines in the code's column at the link's size, where the home network's 30 take one
const LONG_ORIGIN = 'https://openalgo-trading-server-mumbai.example-domain.co.in'
const LONG_LINK = `${LONG_ORIGIN}/device`
// Every code is XXXX-XXXX (groupedCode); W is the widest letter of its alphabet
const WIDEST_CODE = 'WWWW-WWWW'

/** The device sign-in a server at `origin` offers, and the onboarding draft that reached it. */
function draftAt(origin: string): Draft {
  const endpoints: DeviceEndpoints = {
    origin,
    authorization: `${origin}/oauth/device/code`,
    token: `${origin}/oauth/device/token`,
    revocation: `${origin}/oauth/device/revoke`,
    verification: `${origin}/device`,
    scopes: ['read:market', 'read:charts'],
    websocket: { url: null, reachableFromNetwork: true },
  }
  const on: DeviceAvailability = { kind: 'on', endpoints }
  return {
    server: {
      url: origin,
      host: origin.replace(/^https?:\/\//, ''),
      availability: on,
      product: 'web',
      version: '2.0.3.7',
    },
  }
}

/** Every code `kit` is given is the widest one, its QR link to match. */
function widestCodes(kit: DeviceKit) {
  const start = kit.start.bind(kit)
  jest.spyOn(kit, 'start').mockImplementation(async (e, o) => {
    const r = await start(e, o)
    if (r.kind !== 'ok') return r
    const a = r.authorization
    const complete = `${a.verificationUri}?user_code=${WIDEST_CODE}`
    return {
      ...r,
      authorization: { ...a, userCode: WIDEST_CODE, verificationUriComplete: complete },
    }
  })
}

beforeEach(() => {
  usePrefs.setState(PREFS_DEFAULTS)
  jest.useFakeTimers({ now: Date.UTC(2026, 10, 30, 10, 0) })
  jest.spyOn(console, 'info').mockImplementation(() => {})
})
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

/**
 * The device code screen in a theme, its code shown, for a server at `origin` (the home network's
 * unless given); `before` changes the kit first.
 */
async function renderDevice(scheme: Scheme, before?: (kit: DeviceKit) => void, origin = ORIGIN) {
  usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme })
  const fake = fakeDeviceAuth({ origin })
  const kit = createDeviceKit({
    fetch: fake.fetch,
    secureKV: memoryKV(),
    kv: asyncStorageKV,
    now: () => Date.now(),
    WebSocketImpl: fakeSockets().WebSocketImpl,
    allowDevHosts: false,
    openBrowser: jest.fn(async () => {}),
    openURL: jest.fn(async () => {}),
    modelName: () => 'Pixel 8',
  })
  before?.(kit)
  const deps = {
    fetch: jest.fn() as never,
    allowDevHosts: false,
    kv: asyncStorageKV,
    uuid: () => 'u-1',
  }
  await render(
    <ThemeProvider>
      <DeviceKitContext.Provider value={kit}>
        <OnboardingProvider deps={deps} initial={draftAt(origin)}>
          <DeviceRoute />
        </OnboardingProvider>
      </DeviceKitContext.Provider>
    </ThemeProvider>,
  )
  await act(async () => {
    await jest.advanceTimersByTimeAsync(0)
  })
  return { fake, kit }
}

describe.each(['light', 'dark'] as const)('device code screen, Live %s', (scheme) => {
  const paper = PAPER[scheme]

  const renderIt = () => renderDevice(scheme)

  test('the frame sits on the canvas and the title is the text colour, 26 over 32, semibold (the pre-v3 heading size)', async () => {
    await renderIt()
    expect(flat(screen.getByTestId('tv-frame')).backgroundColor).toBe(paper.canvas)
    const title = flat(screen.getByTestId('tv-frame-title'))
    expect(title.color).toBe(paper.text)
    expect(title.fontSize).toBe(26)
    expect(title.lineHeight).toBe(32)
    expect(title.fontWeight).toBe('600')
  })

  test('the lead and the approval link are the text colour; the lead is the body size (20 over 24, its pre-v3 size), the link 26 over 32, medium, monospace', async () => {
    await renderIt()
    for (const words of [DEVICE_COPY.open, DEVICE_COPY.enter]) {
      const lead = flat(screen.getByText(words))
      expect(lead.color).toBe(paper.text)
      expect(lead.fontSize).toBe(20)
      expect(lead.lineHeight).toBe(24)
    }
    const link = flat(screen.getByTestId('device-link'))
    expect(link.color).toBe(paper.text)
    expect(link.fontSize).toBe(26)
    expect(link.lineHeight).toBe(32)
    expect(link.fontWeight).toBe('500')
    expect(link.fontFamily).toBe('monospace')
  })

  test('the code is the Text code variant (44 sp, bold, tracked 4) in monospace on a 53 dp line', async () => {
    await renderIt()
    const code = flat(screen.getByTestId('device-code'))
    expect(code.color).toBe(paper.text)
    expect(code.fontSize).toBe(44)
    expect(code.lineHeight).toBe(53)
    expect(code.fontWeight).toBe('700')
    expect(code.letterSpacing).toBe(4)
    expect(code.fontFamily).toBe('monospace')
  })

  test('the QR is 220 dp, its pre-v3 size', async () => {
    await renderIt()
    const qr = flat(screen.getByTestId('device-qr'))
    expect(qr.width).toBe(220)
    expect(qr.height).toBe(220)
  })

  test('the scopes line, the expiry and the status are the secondary text colour at their pre-v3 sizes: the scopes line the caption size (16 over 20), the expiry and the status the body size (20 over 24)', async () => {
    await renderIt()
    for (const [id, size, height] of [
      ['device-scopes', 16, 20],
      ['device-expiry', 20, 24],
      ['device-status', 20, 24],
    ] as const) {
      const s = flat(screen.getByTestId(id))
      expect({ id, color: s.color, fontSize: s.fontSize, lineHeight: s.lineHeight }).toEqual({
        id,
        color: paper.text2,
        fontSize: size,
        lineHeight: height,
      })
    }
  })

  test('Get a new code is the raised pill; its focus ring is the accent', async () => {
    await renderIt()
    const pill = flat(screen.getByTestId('device-restart'))
    expect(pill.backgroundColor).toBe(paper.raised)
    expect(pill.borderRadius).toBe(8)
    await fireEvent(screen.getByTestId('device-restart'), 'focus')
    const focused = flat(screen.getByTestId('device-restart'))
    expect(focused.borderColor).toBe(paper.accent)
    expect(focused.borderWidth).toBe(3)
  })

  test('Change server is the raised pill too, and takes the accent ring when focused', async () => {
    await renderIt()
    const pill = flat(screen.getByTestId('device-change-server'))
    expect(pill.backgroundColor).toBe(paper.raised)
    await fireEvent(screen.getByTestId('device-change-server'), 'focus')
    expect(flat(screen.getByTestId('device-change-server')).borderColor).toBe(paper.accent)
  })
})

// Review finding A on the v3 restyle: the board's sizes (QR 472 dp, code 96 sp, link 44 sp, title
// 48 sp) cut the code to an ellipsis in a 328 dp column and spilled the QR over the title, the
// scopes line and the buttons. Jest lays nothing out, so these measure the screen as the TV lays it
// out: the content box (src/ui/tv/box.ts), the styles the screen is drawn with, and the words in
// Roboto and in Android's monospace (test/helpers/textWidth.ts). The fullest screen is measured: a
// failed save's line above a new code and its QR, the new code's poll getting no answer ("Can't
// reach the server. Still trying…"). Review finding 2: the code is the widest one, and the link an
// https domain's, 66 characters, which wraps to two lines (it is never cut: it must be readable to
// type); a 30-character home-network link had hidden that the lead and the small lines at the
// board's sizes then ran past the content box.
describe('the device code screen fits the 960 x 540 dp screen', () => {
  const look = (id: string) => flat(screen.getByTestId(id))
  const n = (v: unknown) => Number(v ?? 0)
  type Shown = ReturnType<typeof screen.getByTestId>
  /** A text's line height: the one its style sets (every text measured here sets one). */
  const line = (s: Record<string, unknown>) => {
    expect(s.lineHeight).toEqual(expect.any(Number))
    return n(s.lineHeight)
  }
  /**
   * How many lines monospace `words` take in a box `width` dp wide. Android breaks a link after a
   * `/` or a `-`, or anywhere in a piece longer than the line: each line holds as many whole pieces
   * as fit, so this is never fewer lines than the characters alone would take.
   */
  const monoLines = (words: string, size: number, spacing: number, width: number) => {
    const perLine = Math.floor(width / monoWidth('W', size, spacing))
    expect(perLine).toBeGreaterThan(0)
    let lines = 1
    let used = 0
    for (const piece of words.match(/[^/\- ]*[/\- ]?/g)?.filter(Boolean) ?? []) {
      if (used > 0 && used + piece.length <= perLine) {
        used += piece.length
        continue
      }
      if (used > 0) lines++
      lines += Math.ceil(piece.length / perLine) - 1
      used = piece.length - (Math.ceil(piece.length / perLine) - 1) * perLine
    }
    return lines
  }
  /** A text's height in a box `width` dp wide: its lines, its padding and its margins. */
  const tall = (el: Shown, width: number) => {
    const s = flat(el)
    const words = String(el.props.children)
    const size = n(s.fontSize)
    const lines =
      s.fontFamily === 'monospace'
        ? Math.max(
            Math.ceil(monoWidth(words, size, n(s.letterSpacing)) / width),
            el.props.numberOfLines === 1 ? 1 : monoLines(words, size, n(s.letterSpacing), width),
          )
        : linesAt(words, size, width)
    return (
      lines * line(s) + n(s.paddingTop) + n(s.paddingBottom) + n(s.marginTop) + n(s.marginBottom)
    )
  }
  /** A TvButton's box: its words at the size they are drawn at, its padding and its ring. */
  const button = (id: string, label: string) => {
    const pill = look(id)
    const words = flat(screen.getByText(label))
    const size = n(words.fontSize)
    const edge = (side: unknown) => 2 * n(side) + 2 * n(pill.borderWidth)
    return {
      width: textWidthAtMost(label, size) + edge(pill.paddingHorizontal),
      height: n(words.lineHeight ?? lineOf(size)) + edge(pill.paddingVertical),
    }
  }
  /** The code's column: the content box less the QR and the gap (the left column takes the rest). */
  const codeColumn = () => {
    expect(look('device-left')).toMatchObject({ flex: 1, flexBasis: 0 })
    expect(look('device-right').flexShrink).toBe(0)
    return CONTENT.width - n(look('device-columns').gap) - n(look('device-qr').width)
  }

  const showFullest = async () => {
    const { fake } = await renderDevice(
      'light',
      (kit) => {
        jest.spyOn(kit, 'save').mockRejectedValue(new Error('disk full'))
        widestCodes(kit)
      },
      LONG_ORIGIN,
    )
    fake.approve()
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_000)
    })
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0)
    })
    // the new code's first poll gets no answer
    fake.control.failNext.set('/oauth/device/token', 'throw')
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_000)
    })
    expect(screen.getByTestId('device-error').props.children).toBe(DEVICE_COPY.saveFailed)
    expect(screen.getByTestId('device-link').props.children).toBe(LONG_LINK)
    expect(LONG_LINK.length).toBeGreaterThanOrEqual(64)
    expect(screen.getByTestId('device-code').props.children).toBe(WIDEST_CODE)
    expect(screen.getByTestId('device-status').props.children).toBe(DEVICE_COPY.stillTrying)
    expect(screen.getByTestId('device-qr')).toBeTruthy()
    expect(screen.getByTestId('device-restart')).toBeTruthy()
  }

  test("the save-failed line is the app's body size, 20 over 24, medium, as the notice screens' errors", async () => {
    await showFullest()
    expect(StyleSheet.flatten(screen.getByTestId('device-error').props.style)).toMatchObject({
      fontSize: 20,
      lineHeight: 24,
      fontWeight: '500',
    })
  })

  test('the long link is never cut: it wraps, whole, onto as many lines as it takes', async () => {
    await showFullest()
    const link = screen.getByTestId('device-link')
    expect(link.props.numberOfLines).toBeUndefined()
    expect(link.props.ellipsizeMode).toBeUndefined()
    expect(link.props.adjustsFontSizeToFit).toBeUndefined()
    const s = flat(link)
    for (const key of ['height', 'maxHeight', 'overflow'] as const) expect(s[key]).toBeUndefined()
    // at its size it takes two lines in the code's column, where the home network's link takes one
    expect(monoLines(LONG_LINK, n(s.fontSize), n(s.letterSpacing), codeColumn())).toBe(2)
    expect(monoLines(`${ORIGIN}/device`, n(s.fontSize), n(s.letterSpacing), codeColumn())).toBe(1)
  })

  test('the longest code, at its size, fits on its one line in the column beside the QR', async () => {
    await showFullest()
    const code = screen.getByTestId('device-code')
    expect(code.props.numberOfLines).toBe(1)
    const s = flat(code)
    const size = n(s.fontSize)
    const spacing = n(s.letterSpacing)
    // the widest code, the one shown: in the monospace face or, were it missing, in Roboto, with a
    // tenth to spare for a bold drawn from a regular face
    const longest = String(code.props.children)
    expect(longest).toBe(WIDEST_CODE)
    const drawn =
      1.1 *
      Math.max(
        monoWidth(longest, size, spacing),
        textWidth(longest, size) + spacing * longest.length,
      )
    const room = codeColumn()
    expect({ drawn: Math.ceil(drawn), room, fits: drawn <= room }).toEqual({
      drawn: Math.ceil(drawn),
      room,
      fits: true,
    })
  })

  test('the title, the error line, the code beside the QR, the scopes line and the buttons stack inside the 486 dp content box, so nothing overlaps', async () => {
    await showFullest()
    expect(CONTENT).toEqual({ width: 864, height: 486 })
    expect(look('tv-frame')).toMatchObject({ paddingHorizontal: 48, paddingVertical: 27 })
    expect(screen.queryByTestId('tv-hint')).toBeNull()
    const width = CONTENT.width
    const column = codeColumn()

    // the frame: the title, its gap, then the body (the error line, then the panel)
    const title = tall(screen.getByTestId('tv-frame-title'), width)
    const frameGap = n(look('tv-frame').gap)
    const error = tall(screen.getByTestId('device-error'), width)

    // the panel's columns: the QR beside the lead, the link, the lead and the code
    const qr = look('device-qr')
    expect(qr.width).toBe(qr.height)
    const left = [
      screen.getByText(DEVICE_COPY.open),
      screen.getByTestId('device-link'),
      screen.getByText(DEVICE_COPY.enter),
      screen.getByTestId('device-code'),
    ]
    expect(screen.getByTestId('device-left').children).toHaveLength(left.length)
    const leftH =
      left.reduce((sum, el) => sum + tall(el, column), 0) +
      (left.length - 1) * n(look('device-left').gap)
    const columns = Math.max(n(qr.height), leftH)

    // the scopes line, then the bottom row: the expiry, the status and the two buttons
    const scopes = tall(screen.getByTestId('device-scopes'), width)
    const bottom = look('device-bottom')
    const rowGap = n(bottom.gap)
    const restart = button('device-restart', DEVICE_COPY.restart)
    const server = button('device-change-server', DEVICE_COPY.changeServer)
    // the focused button grows to 1.05 (design 5.0): the wider one's grow is room the row keeps
    const actions =
      restart.width +
      n(look('device-actions').gap) +
      server.width +
      Math.max(restart.width, server.width) * (focus.scale - 1)
    const expiry = flat(screen.getByTestId('device-expiry'))
    const expiryW = textWidthAtMost(expiresInText(600_000), n(expiry.fontSize))
    // the status's room, less the grow too: a few dp narrower than the TV lays it out, so its lines
    // are counted at their most ("Can't reach the server. Still trying…", the one shown, takes two)
    const statusRoom = width - expiryW - 2 * rowGap - actions
    // the buttons and the whole expiry fit beside each other, the status in the room between
    expect({ statusRoom: Math.floor(statusRoom), fits: statusRoom > 0 }).toEqual({
      statusRoom: Math.floor(statusRoom),
      fits: true,
    })
    const status = flat(screen.getByTestId('device-status'))
    const statusLines = Math.max(
      ...[DEVICE_COPY.waiting, DEVICE_COPY.stillTrying].map((s) =>
        linesAt(s, n(status.fontSize), statusRoom),
      ),
    )
    const bottomH = Math.max(
      n(bottom.minHeight),
      Math.max(restart.height, server.height) * focus.scale,
      line(expiry),
      statusLines * line(status),
    )

    const bodyGap = n(look('device-body').gap)
    const used = title + frameGap + error + columns + bodyGap + scopes + bodyGap + bottomH
    expect({ used: Math.ceil(used), room: CONTENT.height, fits: used <= CONTENT.height }).toEqual({
      used: Math.ceil(used),
      room: 486,
      fits: true,
    })
  })
})
