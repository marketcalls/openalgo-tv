// The hint line at the foot of a TV screen (Paper: TvHint). Its colours are pinned to the Paper file
// "OpenAlgo TV v3" (01MAAQMNPXNTXFDDQC797EG2Q9, Foundations): Live light and Live dark. The board is
// drawn at about twice the 960 x 540 dp screen, so its sizes are the app's caption, not the board's.
import { render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '../theme'
import { TvHint } from './TvHint'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

beforeEach(() => usePrefs.setState(PREFS_DEFAULTS))

const PAPER = {
  light: { text: '#0f0f0f', text2: '#525252', text3: '#6e6e6e' },
  dark: { text: '#f3f3f3', text2: '#ababab', text3: '#828282' },
} as const

describe.each(['light', 'dark'] as const)('Live %s', (scheme) => {
  const paper = PAPER[scheme]

  const show = (theme?: 'light' | 'dark') =>
    render(
      <ThemeProvider>
        <TvHint theme={theme} text="OK: open chart · Up: top bar" />
      </ThemeProvider>,
    )

  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  // Review finding 1 on the v3 restyle: the board draws at about twice the 960 x 540 dp screen, so
  // its 24 over 32 hint is not the app's. The hint is the app's caption size, on a line of
  // ceil(1.2 x size), so no screen picks up a board size from it.
  test('the line is 20 high, with 16 px words (the caption size) at a 20 px line height in the secondary colour', async () => {
    await show(scheme)
    expect(flat(screen.getByTestId('tv-hint'))).toMatchObject({ height: 20, flexShrink: 0 })
    expect(flat(screen.getByTestId('tv-hint-text'))).toMatchObject({
      fontSize: 16,
      lineHeight: 20,
      color: paper.text2,
    })
  })

  test('the key before the colon is the text colour, semibold', async () => {
    await show(scheme)
    expect(flat(screen.getByText('OK:'))).toMatchObject({ color: paper.text, fontWeight: '600' })
    expect(flat(screen.getByText('Up:'))).toMatchObject({ color: paper.text, fontWeight: '600' })
  })

  test('the action after the key is the secondary text colour', async () => {
    await show(scheme)
    expect(flat(screen.getByText(/open chart/))).toMatchObject({ color: paper.text2 })
    expect(flat(screen.getByText(/top bar/))).toMatchObject({ color: paper.text2 })
  })

  test('the separator between parts is the muted text colour', async () => {
    await show(scheme)
    const separators = screen.getAllByText(/·/)
    expect(separators).toHaveLength(1)
    expect(flat(separators[0] as never)).toMatchObject({ color: paper.text3 })
  })

  test('the look follows the app theme when no theme is passed', async () => {
    await show()
    expect(flat(screen.getByText('OK:'))).toMatchObject({ color: paper.text })
  })
})

test('an empty text draws no parts', async () => {
  await render(
    <ThemeProvider>
      <TvHint theme="dark" text="" />
    </ThemeProvider>,
  )
  expect(screen.queryByText('OK:')).toBeNull()
  expect(screen.queryByText(/·/)).toBeNull()
})
