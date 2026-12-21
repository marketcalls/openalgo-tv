// The device-code screen's look (Paper: "Code / Live light" a6OQ and "Code / Live dark" a6N6, OpenAlgo
// TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The colours are the literal values read from the file's
// computed styles: the canvas, the title, the lead and link and code, the secondary line, the two
// pills and the focus ring. The board is drawn at about twice the 960 x 540 dp screen, so its sizes
// are not the app's (review finding A on the v3 restyle): the title, the link, the code and the QR
// keep their pre-v3 sizes (v0.1.2), and the tests at the foot measure that the screen fits.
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
const ENDPOINTS: DeviceEndpoints = {
  origin: ORIGIN,
  authorization: `${ORIGIN}/oauth/device/code`,
  token: `${ORIGIN}/oauth/device/token`,
  revocation: `${ORIGIN}/oauth/device/revoke`,
  verification: `${ORIGIN}/device`,
  scopes: ['read:market', 'read:charts'],
  websocket: { url: null, reachableFromNetwork: true },
}
const on: DeviceAvailability = { kind: 'on', endpoints: ENDPOINTS }
const DRAFT: Draft = {
  server: {
    url: ORIGIN,
    host: '192.168.1.6:5000',
    availability: on,
    product: 'web',
    version: '2.0.3.7',
  },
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

/** The device code screen in a theme, its code shown; `before` changes the kit first. */
async function renderDevice(scheme: Scheme, before?: (kit: DeviceKit) => void) {
  usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme })
  const fake = fakeDeviceAuth({ origin: ORIGIN })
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
        <OnboardingProvider deps={deps} initial={DRAFT}>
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

  test('the lead and the approval link are the text colour; the link is 26 over 32, medium, monospace', async () => {
    await renderIt()
    const lead = flat(screen.getByText('On your phone or computer, open'))
    expect(lead.color).toBe(paper.text)
    expect(lead.fontSize).toBe(30)
    expect(lead.lineHeight).toBe(40)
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

  test('the scopes line, the expiry and the status are the secondary text colour, 24 over 32', async () => {
    await renderIt()
    for (const el of [
      screen.getByTestId('device-scopes'),
      screen.getByTestId('device-expiry'),
      screen.getByTestId('device-status'),
    ]) {
      const s = flat(el)
      expect(s.color).toBe(paper.text2)
      expect(s.fontSize).toBe(24)
      expect(s.lineHeight).toBe(32)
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
// failed save's line above a new code and its QR.
describe('the device code screen fits the 960 x 540 dp screen', () => {
  const look = (id: string) => flat(screen.getByTestId(id))
  const n = (v: unknown) => Number(v ?? 0)
  type Shown = ReturnType<typeof screen.getByTestId>
  /** A text's line height: the one its style sets (every text measured here sets one). */
  const line = (s: Record<string, unknown>) => {
    expect(s.lineHeight).toEqual(expect.any(Number))
    return n(s.lineHeight)
  }
  /** A text's height in a box `width` dp wide: its lines, its padding and its margins. */
  const tall = (el: Shown, width: number) => {
    const s = flat(el)
    const words = String(el.props.children)
    const size = n(s.fontSize)
    const lines =
      s.fontFamily === 'monospace'
        ? Math.ceil(monoWidth(words, size, n(s.letterSpacing)) / width)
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
    const { fake } = await renderDevice('light', (kit) => {
      jest.spyOn(kit, 'save').mockRejectedValue(new Error('disk full'))
    })
    fake.approve()
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_000)
    })
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0)
    })
    expect(screen.getByTestId('device-error').props.children).toBe(DEVICE_COPY.saveFailed)
    expect(screen.getByTestId('device-code').props.children).toMatch(/^[A-Z]{4}-[A-Z]{4}$/)
    expect(screen.getByTestId('device-qr')).toBeTruthy()
    expect(screen.getByTestId('device-restart')).toBeTruthy()
  }

  test('the longest code, at its size, fits on its one line in the column beside the QR', async () => {
    await showFullest()
    const code = screen.getByTestId('device-code')
    expect(code.props.numberOfLines).toBe(1)
    const s = flat(code)
    const size = n(s.fontSize)
    const spacing = n(s.letterSpacing)
    // every code is XXXX-XXXX (groupedCode); at its widest, eight Ws: in the monospace face or, were
    // it missing, in Roboto, with a tenth to spare for a bold drawn from a regular face
    const longest = 'WWWW-WWWW'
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
    // are counted at their most ("Can't reach the server. Still trying…" takes three)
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
