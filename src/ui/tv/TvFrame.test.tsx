// The TV frame (Paper: TvFrame, OpenAlgo TV v3, fileId 01MAAQMNPXNTXFDDQC797EG2Q9, Foundations):
// the Live light and Live dark looks. The colours below are the literal values read from the Paper
// file, and the sizes are literal too, not imports from the tokens, so a token change that moves
// them is caught here. The board is drawn at about twice the 960 x 540 dp screen, so the title's
// sizes are the app's (v0.1.2's heading), not the board's, unless a screen asks for `display`.
import { render, screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { TvFrame } from './TvFrame'

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

beforeEach(() => usePrefs.setState(PREFS_DEFAULTS))

const PAPER = {
  light: { canvas: '#f5f5f5', surface: '#ffffff', text: '#0f0f0f', text2: '#525252' },
  dark: { canvas: '#040404', surface: '#0a0a0a', text: '#f3f3f3', text2: '#ababab' },
} as const

describe.each(['light', 'dark'] as const)('Live %s', (scheme) => {
  const paper = PAPER[scheme]

  test('the frame fills the screen inside the safe area: 48 dp at the sides, 27 dp top and bottom, gap 24', async () => {
    await render(<TvFrame theme={scheme} hint="" />)
    expect(flat(screen.getByTestId('tv-frame'))).toMatchObject({
      flex: 1,
      paddingHorizontal: 48,
      paddingVertical: 27,
      gap: 24,
      overflow: 'hidden',
      backgroundColor: paper.canvas,
    })
  })

  test('the surface ground is the surface colour', async () => {
    await render(<TvFrame theme={scheme} ground="surface" hint="" />)
    expect(flat(screen.getByTestId('tv-frame'))).toMatchObject({ backgroundColor: paper.surface })
  })

  // Review finding 1 on the v3 restyle: the board draws at about twice the 960 x 540 dp screen, so
  // its 48 sp title is not the app's. Left out, the title is the app's heading size, so no screen
  // picks up a board size by default.
  test('the title is 26 px semibold on a 32 px line, tracked -0.02em, in the text colour, when no titleSize is given', async () => {
    await render(<TvFrame theme={scheme} title="Watchlist" hint="" />)
    expect(flat(screen.getByTestId('tv-frame-title'))).toMatchObject({
      fontSize: 26,
      lineHeight: 32,
      fontWeight: '600',
      letterSpacing: -0.52,
      color: paper.text,
      flexShrink: 0,
    })
  })

  test('titleSize display: the title is 48 px semibold on a 56 px line, tracked -0.02em, in the text colour', async () => {
    await render(<TvFrame theme={scheme} title="Watchlist" titleSize="display" hint="" />)
    expect(flat(screen.getByTestId('tv-frame-title'))).toMatchObject({
      fontSize: 48,
      lineHeight: 56,
      fontWeight: '600',
      letterSpacing: -0.96,
      color: paper.text,
      flexShrink: 0,
    })
  })

  // Review finding A on the v3 restyle: the board draws at about twice the screen, and the device
  // code screen needs the height its 48 sp title took, so it keeps the pre-v3 heading size.
  test('titleSize heading: the title is 26 px semibold on a 32 px line, tracked -0.02em, in the text colour', async () => {
    await render(<TvFrame theme={scheme} title="Sign in with a code" titleSize="heading" hint="" />)
    expect(flat(screen.getByTestId('tv-frame-title'))).toMatchObject({
      fontSize: 26,
      lineHeight: 32,
      fontWeight: '600',
      letterSpacing: -0.52,
      color: paper.text,
      flexShrink: 0,
    })
  })

  test('no title is drawn when the title is empty', async () => {
    await render(<TvFrame theme={scheme} hint="" />)
    expect(screen.queryByTestId('tv-frame-title')).toBeNull()
  })

  test('the body takes the rest of the height and the children sit in it', async () => {
    await render(
      <TvFrame theme={scheme} hint="">
        <Text>body content</Text>
      </TvFrame>,
    )
    expect(flat(screen.getByTestId('tv-frame-body'))).toMatchObject({
      flexGrow: 1,
      flexBasis: 0,
      minHeight: 0,
    })
    expect(screen.getByText('body content')).toBeTruthy()
  })

  test('the hint line is drawn at the foot in the secondary text colour', async () => {
    await render(<TvFrame theme={scheme} hint="OK: open chart · Up: top bar" />)
    expect(screen.getByTestId('tv-hint')).toBeTruthy()
    expect(flat(screen.getByText(/open chart/))).toMatchObject({ color: paper.text2 })
  })

  test('no hint line is drawn when the hint is empty', async () => {
    await render(<TvFrame theme={scheme} hint="" />)
    expect(screen.queryByTestId('tv-hint')).toBeNull()
  })
})
