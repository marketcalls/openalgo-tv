// The device-off screen's look (Paper: "Notice / Live dark" a6N8 and "Notice / Live light" a6P6, OpenAlgo
// TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The colours are read from the file's computed styles: the canvas,
// the text, the secondary text and the loss colour. The board is drawn at about twice the 960 x 540 dp
// screen, so its sizes are not the app's (review finding 1 on the v3 restyle): the reason is the heading
// title TvFrame draws (26 over 32, semibold, tracked -0.02em), and the fix, the admin line and the error
// keep their v0.1.2 body size, 20 over 24. noticeFit.test.tsx measures that the screen fits.
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import DeviceOffRoute from '~/app/(onboarding)/device-off'
import { asyncStorageKV } from '~/core/config/bindings'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { type Draft, OnboardingProvider } from '~/features/onboarding/context'
import { ThemeProvider } from '~/ui/theme'
import { scriptedFetch } from '../../../test/helpers/fakeFetch'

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
    loss: '#cd1622',
  },
  dark: {
    canvas: '#040404',
    text: '#f3f3f3',
    text2: '#ababab',
    loss: '#ff5e5e',
  },
} as const

const ORIGIN = 'http://192.168.1.6:5000'
const DRAFT: Draft = {
  server: {
    url: ORIGIN,
    host: '192.168.1.6:5000',
    availability: { kind: 'off', reason: 'turned_off' },
    product: 'web',
    version: '2.0.3.8',
  },
}

beforeEach(() => {
  usePrefs.setState(PREFS_DEFAULTS)
})

describe.each(['light', 'dark'] as const)('device-off screen, Live %s', (scheme) => {
  const paper = PAPER[scheme]

  const renderIt = async () => {
    usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme })
    await render(
      <ThemeProvider>
        <OnboardingProvider
          deps={{
            fetch: scriptedFetch({}),
            allowDevHosts: false,
            kv: asyncStorageKV,
            uuid: () => 'u-1',
          }}
          initial={DRAFT}
        >
          <DeviceOffRoute />
        </OnboardingProvider>
      </ThemeProvider>,
    )
    await act(async () => {})
  }

  test('the frame sits on the canvas', async () => {
    await renderIt()
    expect(flat(screen.getByTestId('tv-frame')).backgroundColor).toBe(paper.canvas)
  })

  test('the reason is the text colour, 26 over 32, semibold, tracked -0.02em (the heading title, as TvFrame draws it)', async () => {
    await renderIt()
    const reason = flat(screen.getByTestId('device-off-reason'))
    expect(reason.color).toBe(paper.text)
    expect(reason.fontSize).toBe(26)
    expect(reason.lineHeight).toBe(32)
    expect(reason.fontWeight).toBe('600')
    expect(reason.letterSpacing).toBe(-0.52)
  })

  test('the fix is the text colour, 20 over 24 (the body size)', async () => {
    await renderIt()
    const fix = flat(screen.getByTestId('device-off-fix'))
    expect(fix.color).toBe(paper.text)
    expect(fix.fontSize).toBe(20)
    expect(fix.lineHeight).toBe(24)
  })

  test('the admin line is the secondary text colour, 20 over 24 (the body size)', async () => {
    await renderIt()
    const page = flat(screen.getByTestId('device-off-page'))
    expect(page.color).toBe(paper.text2)
    expect(page.fontSize).toBe(20)
    expect(page.lineHeight).toBe(24)
  })

  test('an error after Check again is the loss colour, 20 over 24, medium weight (the body size)', async () => {
    await renderIt()
    await fireEvent.press(screen.getByTestId('device-off-check'))
    const err = flat(await screen.findByTestId('device-off-error'))
    // the submit's last state update (busy off) lands inside this test, not the next one
    await screen.findByText('Check again')
    expect(err.color).toBe(paper.loss)
    expect(err.fontSize).toBe(20)
    expect(err.lineHeight).toBe(24)
    expect(err.fontWeight).toBe('500')
  })
})
