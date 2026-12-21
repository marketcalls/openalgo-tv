// The device-code screen's look (Paper: "Code / Live light" a6OQ and "Code / Live dark" a6N6, OpenAlgo
// TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The literal values are read from the file's computed styles:
// the canvas, the title, the lead and link and code, the secondary line, the two pills and the focus ring.
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import DeviceRoute from '~/app/(onboarding)/device'
import {
  type DeviceAvailability,
  type DeviceEndpoints,
  DeviceKitContext,
} from '~/core/auth/contract'
import { createDeviceKit } from '~/core/auth/kit'
import { asyncStorageKV } from '~/core/config/bindings'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { fakeDeviceAuth } from '../../../test/helpers/fakeDeviceAuth'
import { fakeSockets } from '../../../test/helpers/fakeSocket'
import { memoryKV } from '../../../test/helpers/memoryKV'
import { type Draft, OnboardingProvider } from './context'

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

describe.each(['light', 'dark'] as const)('device code screen, Live %s', (scheme) => {
  const paper = PAPER[scheme]

  const renderIt = async () => {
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
  }

  test('the frame sits on the canvas and the title is the text colour, 48 over 56, semibold', async () => {
    await renderIt()
    expect(flat(screen.getByTestId('tv-frame')).backgroundColor).toBe(paper.canvas)
    const title = flat(screen.getByTestId('tv-frame-title'))
    expect(title.color).toBe(paper.text)
    expect(title.fontSize).toBe(48)
    expect(title.lineHeight).toBe(56)
    expect(title.fontWeight).toBe('600')
  })

  test('the lead and the approval link are the text colour; the link is 44 over 56, medium', async () => {
    await renderIt()
    const lead = flat(screen.getByText('On your phone or computer, open'))
    expect(lead.color).toBe(paper.text)
    expect(lead.fontSize).toBe(30)
    expect(lead.lineHeight).toBe(40)
    const link = flat(screen.getByTestId('device-link'))
    expect(link.fontSize).toBe(44)
    expect(link.lineHeight).toBe(56)
    expect(link.fontWeight).toBe('500')
  })

  test('the code is 96 over 112, semibold, tracked 0.06em', async () => {
    await renderIt()
    const code = flat(screen.getByTestId('device-code'))
    expect(code.color).toBe(paper.text)
    expect(code.fontSize).toBe(96)
    expect(code.lineHeight).toBe(112)
    expect(code.fontWeight).toBe('600')
    expect(code.letterSpacing).toBe(5.76)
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
    expect(focused.borderWidth).toBe(2)
  })

  test('Change server is the raised pill too, and takes the accent ring when focused', async () => {
    await renderIt()
    const pill = flat(screen.getByTestId('device-change-server'))
    expect(pill.backgroundColor).toBe(paper.raised)
    await fireEvent(screen.getByTestId('device-change-server'), 'focus')
    expect(flat(screen.getByTestId('device-change-server')).borderColor).toBe(paper.accent)
  })
})
