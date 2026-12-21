// The desktop-not-yet screen's look (Paper: "Notice / Live dark" a6O4 and "Notice / Live light" a6PC,
// OpenAlgo TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The literal values are read from the file's computed
// styles: the canvas, the reason heading (48 over 56, semibold, tracked -0.02em), the fix (30 over 40),
// and the actions row (24 dp above the buttons, 16 dp between them).
import { act, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import DesktopNotYetRoute from '~/app/(onboarding)/desktop-not-yet'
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
  },
  dark: {
    canvas: '#040404',
    text: '#f3f3f3',
  },
} as const

const ORIGIN = 'http://192.168.1.6:5000'
const DRAFT: Draft = {
  server: {
    url: ORIGIN,
    host: '192.168.1.6:5000',
    availability: { kind: 'absent' },
    product: 'desktop',
    version: '1.0.11',
  },
}

beforeEach(() => {
  usePrefs.setState(PREFS_DEFAULTS)
})

describe.each(['light', 'dark'] as const)('desktop-not-yet screen, Live %s', (scheme) => {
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
          <DesktopNotYetRoute />
        </OnboardingProvider>
      </ThemeProvider>,
    )
    await act(async () => {})
  }

  test('the frame sits on the canvas', async () => {
    await renderIt()
    expect(flat(screen.getByTestId('tv-frame')).backgroundColor).toBe(paper.canvas)
  })

  test('the reason is the text colour, 48 over 56, semibold, tracked -0.02em', async () => {
    await renderIt()
    const reason = flat(screen.getByTestId('desktop-not-yet-reason'))
    expect(reason.color).toBe(paper.text)
    expect(reason.fontSize).toBe(48)
    expect(reason.lineHeight).toBe(56)
    expect(reason.fontWeight).toBe('600')
    expect(reason.letterSpacing).toBe(-0.96)
  })

  test('the fix is the text colour, 30 over 40', async () => {
    await renderIt()
    const fix = flat(screen.getByTestId('desktop-not-yet-fix'))
    expect(fix.color).toBe(paper.text)
    expect(fix.fontSize).toBe(30)
    expect(fix.lineHeight).toBe(40)
  })
})
