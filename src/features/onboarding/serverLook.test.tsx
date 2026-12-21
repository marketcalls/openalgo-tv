// The server screen's look (Paper: "Server / Live light" a6OC and "Server / Live dark" a6N4, OpenAlgo TV
// v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The literal values are read from the Paper file's tokens: the
// canvas, the title and hint and error colours, the field's edge, and the Continue pill.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import ServerRoute from '~/app/(onboarding)/server'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { scriptedFetch } from '../../../test/helpers/fakeFetch'
import { memoryKV } from '../../../test/helpers/memoryKV'
import { OnboardingProvider } from './context'
import { COPY } from './copy'

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }),
  Redirect: () => null,
}))

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

// The Paper values, per look (the tokens of the file, hex as the screen reads them)
const PAPER = {
  light: {
    canvas: '#f5f5f5',
    text: '#0f0f0f',
    text2: '#525252',
    line: '#e3e3e3',
    raised: '#f6f6f6',
    loss: '#cd1622',
  },
  dark: {
    canvas: '#040404',
    text: '#f3f3f3',
    text2: '#ababab',
    line: '#1e1e1e',
    raised: '#131313',
    loss: '#ff5e5e',
  },
} as const

beforeEach(() => usePrefs.setState(PREFS_DEFAULTS))

describe.each(['light', 'dark'] as const)('server screen, Live %s', (scheme) => {
  const paper = PAPER[scheme]

  const renderIt = async () => {
    usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme })
    return await render(
      <ThemeProvider>
        <OnboardingProvider
          deps={{
            fetch: scriptedFetch({}),
            allowDevHosts: false,
            kv: memoryKV(),
            uuid: () => 'u-1',
          }}
        >
          <ServerRoute />
        </OnboardingProvider>
      </ThemeProvider>,
    )
  }

  test('the frame sits on the canvas and its title is the text colour', async () => {
    await renderIt()
    await screen.findByTestId('server-url')
    expect(flat(screen.getByTestId('tv-frame')).backgroundColor).toBe(paper.canvas)
    expect(flat(screen.getByTestId('tv-frame-title')).color).toBe(paper.text)
    expect(screen.getByTestId('tv-frame-title').props.children).toBe('Connect to OpenAlgo')
  })

  test('the address hint is the secondary text colour, 24 over 32', async () => {
    await renderIt()
    await screen.findByTestId('server-url')
    const hint = screen.getByText(COPY.hint)
    expect(flat(hint).color).toBe(paper.text2)
    expect(flat(hint).fontSize).toBe(24)
    expect(flat(hint).lineHeight).toBe(32)
  })

  test('the field edge is the line colour at rest', async () => {
    await renderIt()
    const field = await screen.findByTestId('server-url')
    expect(flat(field).borderColor).toBe(paper.line)
  })

  test('Continue is the raised pill with the text colour', async () => {
    await renderIt()
    await screen.findByTestId('server-url')
    const pill = flat(screen.getByTestId('server-continue'))
    expect(pill.backgroundColor).toBe(paper.raised)
    expect(pill.borderRadius).toBe(8)
  })

  test('an error line is the loss colour, 24 over 32, medium weight', async () => {
    await renderIt()
    await screen.findByTestId('server-url')
    await fireEvent.changeText(screen.getByTestId('server-url'), '')
    await fireEvent.press(screen.getByTestId('server-continue'))
    const err = await screen.findByTestId('server-error')
    // the submit's last state update (busy off) lands inside this test, not the next one
    await screen.findByText('Continue')
    expect(flat(err).color).toBe(paper.loss)
    expect(flat(err).fontSize).toBe(24)
    expect(flat(err).lineHeight).toBe(32)
    expect(flat(err).fontWeight).toBe('500')
  })
})
