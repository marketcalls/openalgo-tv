// The update screen's look (Paper: "Notice / Live dark / Update OpenAlgo" a6O0 and "Notice / Live light /
// Update OpenAlgo" a6P8, OpenAlgo TV v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The literal values are read from the
// file's computed styles: the canvas, the reason heading (48 over 56, semibold, tracked -0.02em), the fix and
// the two install lines (30 over 40, the text colour), and the buttons' row (24 dp above the buttons).
import { act, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import UpdateRoute from '~/app/(onboarding)/update'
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
    product: 'web',
    version: '2.0.2.0',
  },
}

beforeEach(() => {
  usePrefs.setState(PREFS_DEFAULTS)
})

describe.each(['light', 'dark'] as const)('update screen, Live %s', (scheme) => {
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
          <UpdateRoute />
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
    const reason = flat(screen.getByTestId('update-reason'))
    expect(reason.color).toBe(paper.text)
    expect(reason.fontSize).toBe(48)
    expect(reason.lineHeight).toBe(56)
    expect(reason.fontWeight).toBe('600')
    expect(reason.letterSpacing).toBe(-0.96)
  })

  test('the fix and the two install lines are the text colour, 30 over 40', async () => {
    await renderIt()
    for (const id of ['update-fix', 'update-native', 'update-docker']) {
      const line = flat(screen.getByTestId(id))
      expect(line.color).toBe(paper.text)
      expect(line.fontSize).toBe(30)
      expect(line.lineHeight).toBe(40)
    }
  })
})
