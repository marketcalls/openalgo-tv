// The server screen's look (Paper: "Server / Live light" a6OC and "Server / Live dark" a6N4, OpenAlgo TV
// v3, 01MAAQMNPXNTXFDDQC797EG2Q9). The literal colours are read from the Paper file's tokens: the
// canvas, the title and hint and error colours, the field's edge, and the Continue pill. The board is
// drawn at about twice the 960 x 540 dp screen, so its sizes are not the app's (review finding C on
// the v3 restyle): the form spans the content box and the title, the hint and the error keep their
// pre-v3 sizes (v0.1.2), and the tests at the foot measure that the screen fits.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import ServerRoute from '~/app/(onboarding)/server'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ApiError, userMessage } from '~/core/http/errors'
import { buildTheme, type Scheme, ThemeProvider } from '~/ui/theme'
import { focus, spacing, type } from '~/ui/tokens'
import { CONTENT, lineOf } from '~/ui/tv/box'
import { scriptedFetch } from '../../../test/helpers/fakeFetch'
import { memoryKV } from '../../../test/helpers/memoryKV'
import { linesAt, textWidthAtMost } from '../../../test/helpers/textWidth'
import { OnboardingProvider } from './context'
import { COPY, type UrlError, urlErrorText } from './copy'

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

/** The server screen in a theme, its field shown. */
async function renderServer(scheme: Scheme) {
  usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme })
  await render(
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
  return await screen.findByTestId('server-url')
}

/** Enters `address` and selects Continue, then waits for the error line and the submit's end. */
async function submitFor(address: string) {
  await fireEvent.changeText(screen.getByTestId('server-url'), address)
  await fireEvent.press(screen.getByTestId('server-continue'))
  const err = await screen.findByTestId('server-error')
  // the submit's last state update (busy off) lands inside this test, not the next one
  await screen.findByText('Continue')
  return err
}

describe.each(['light', 'dark'] as const)('server screen, Live %s', (scheme) => {
  const paper = PAPER[scheme]

  const renderIt = () => renderServer(scheme)

  test('the frame sits on the canvas and its title is the text colour, 26 over 32, semibold (the pre-v3 heading size)', async () => {
    await renderIt()
    expect(flat(screen.getByTestId('tv-frame')).backgroundColor).toBe(paper.canvas)
    const title = flat(screen.getByTestId('tv-frame-title'))
    expect(title.color).toBe(paper.text)
    expect(title.fontSize).toBe(type.heading)
    expect(title.lineHeight).toBe(lineOf(type.heading))
    expect(title.fontWeight).toBe('600')
    expect(screen.getByTestId('tv-frame-title').props.children).toBe('Connect to OpenAlgo')
  })

  test('the address hint is the secondary text colour, 16 over 20 (the pre-v3 caption size)', async () => {
    await renderIt()
    const hint = screen.getByText(COPY.hint)
    expect(flat(hint).color).toBe(paper.text2)
    expect(flat(hint).fontSize).toBe(type.caption)
    expect(flat(hint).lineHeight).toBe(lineOf(type.caption))
  })

  test('the field edge is the line colour at rest', async () => {
    const field = await renderIt()
    expect(flat(field).borderColor).toBe(paper.line)
  })

  test('Continue is the raised pill with the text colour', async () => {
    await renderIt()
    const pill = flat(screen.getByTestId('server-continue'))
    expect(pill.backgroundColor).toBe(paper.raised)
    expect(pill.borderRadius).toBe(8)
  })

  test('an error line is the loss colour, 20 over 24, medium weight (the pre-v3 body size)', async () => {
    await renderIt()
    const err = await submitFor('')
    expect(flat(err).color).toBe(paper.loss)
    expect(flat(err).fontSize).toBe(type.body)
    expect(flat(err).lineHeight).toBe(lineOf(type.body))
    expect(flat(err).fontWeight).toBe('500')
  })
})

// Review finding C on the v3 restyle: the board's form (1120 dp wide, its hint and errors at 24 sp)
// sat in the 864 dp content box, and TvFrame clips, so the field's right side, its focus ring and
// the end of a long error (the localhost one, about 1038 dp at 24 sp) were cut off. Jest lays
// nothing out, so these measure the screen as the TV lays it out: the content box
// (src/ui/tv/box.ts), the styles the screen is drawn with, and the words in Roboto
// (test/helpers/textWidth.ts). The localhost error is shown: the longest line the finding names.
describe('the server screen fits the 960 x 540 dp screen', () => {
  const look = (id: string) => flat(screen.getByTestId(id))
  const n = (v: unknown) => Number(v ?? 0)
  const side = (s: Record<string, unknown>, edge: 'Left' | 'Right', what: 'margin' | 'padding') =>
    n(s[`${what}${edge}`] ?? s[`${what}Horizontal`] ?? s[what])
  const top = (s: Record<string, unknown>, what: 'margin' | 'padding') =>
    n(s[`${what}Top`] ?? s[`${what}Vertical`] ?? s[what])
  const bottom = (s: Record<string, unknown>, what: 'margin' | 'padding') =>
    n(s[`${what}Bottom`] ?? s[`${what}Vertical`] ?? s[what])
  /** A text's line height: the one its style sets, else `ceil(1.2 x size)` (design 5.0). */
  const line = (s: Record<string, unknown>) => n(s.lineHeight ?? lineOf(n(s.fontSize)))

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
   * Every error line the server screen can show: the address rules' lines, the server step's own
   * (the server copy's lines but its pre-fill and its hint), and a banned IP's (flow.ts shows
   * `userMessage` for it).
   */
  const ERRORS: readonly string[] = [
    ...(Object.keys(REASONS) as UrlError[]).map(urlErrorText),
    ...Object.entries(COPY)
      .filter(([key]) => key !== 'prefill' && key !== 'hint')
      .map(([, text]) => text),
    userMessage(new ApiError({ kind: 'IpBanned', status: 403, endpoint: '/auth/app-info' })),
  ]

  const LOCALHOST = urlErrorText('dev_host_in_release')

  /** The screen with the localhost error under the field. */
  const showLocalhostError = async () => {
    await renderServer('light')
    const err = await submitFor('http://localhost:5000')
    expect(err.props.children).toBe(LOCALHOST)
    expect(screen.queryByTestId('tv-hint')).toBeNull()
  }

  /**
   * The form's box across the content box: the frame's body stretches its children across the
   * 864 dp content box (a column, its items stretched), so a form with no width of its own is the
   * content box wide less its margins, and one with a width is that wide (its min and max widths
   * held).
   */
  const formBox = () => {
    expect(CONTENT).toEqual({ width: 864, height: 486 })
    expect(look('tv-frame')).toMatchObject({
      paddingHorizontal: spacing.safeX,
      paddingVertical: spacing.safeY,
    })
    const body = look('tv-frame-body')
    expect(body.flexDirection ?? 'column').toBe('column')
    expect(body.alignItems ?? 'stretch').toBe('stretch')
    expect(side(body, 'Left', 'padding') + side(body, 'Right', 'padding')).toBe(0)
    const s = look('server-form')
    const left = side(s, 'Left', 'margin')
    let width: number
    if (s.width === undefined) {
      expect(s.alignSelf ?? 'stretch').toBe('stretch')
      width = CONTENT.width - left - side(s, 'Right', 'margin')
    } else {
      expect(typeof s.width).toBe('number')
      width = n(s.width)
    }
    if (typeof s.maxWidth === 'number') width = Math.min(width, s.maxWidth)
    if (typeof s.minWidth === 'number') width = Math.max(width, s.minWidth)
    return {
      style: s,
      left,
      width,
      // the room inside the form, where the field, the hint, the error and the action lie
      innerLeft: left + side(s, 'Left', 'padding'),
      innerWidth: width - side(s, 'Left', 'padding') - side(s, 'Right', 'padding'),
    }
  }

  test('the form, the field and its focus ring lie inside the 864 dp content box', async () => {
    await showLocalhostError()
    const form = formBox()
    const right = form.left + form.width
    expect({ left: form.left, right, fits: form.left >= 0 && right <= CONTENT.width }).toEqual({
      left: form.left,
      right,
      fits: true,
    })

    // focused, the field's ring is its own 3 dp border in the focus colour, inside its box; the
    // field does not grow, and spans the form (no width of its own)
    await fireEvent(screen.getByTestId('server-url'), 'focus')
    const field = look('server-url')
    expect(field.borderColor).toBe(buildTheme('light').focus)
    expect(field.borderWidth).toBe(focus.ringWidth)
    expect(field.transform).toBeUndefined()
    expect(field.width).toBeUndefined()
    const ring = {
      left: form.innerLeft + side(field, 'Left', 'margin'),
      right: form.innerLeft + form.innerWidth - side(field, 'Right', 'margin'),
    }
    expect({ ...ring, fits: ring.left >= 0 && ring.right <= CONTENT.width }).toEqual({
      ...ring,
      fits: true,
    })

    // Continue sits at the form's left edge; focused it grows to 1.05 about its centre (design
    // 5.0), half the grow on each side: the left half lies in the 48 dp safe margin, which the
    // frame shows (it clips at the screen's edge), and the right half stays in the content box
    for (const label of ['Continue', 'Checking…']) {
      const pill = look('server-continue')
      const words = flat(screen.getByText('Continue'))
      const width =
        textWidthAtMost(label, n(words.fontSize)) +
        side(pill, 'Left', 'padding') +
        side(pill, 'Right', 'padding') +
        2 * n(pill.borderWidth)
      const half = (width * (focus.scale - 1)) / 2
      const grown = { left: form.innerLeft - half, right: form.innerLeft + width + half }
      expect({
        label,
        ...grown,
        fits: grown.left >= -spacing.safeX && grown.right <= CONTENT.width,
      }).toEqual({ label, ...grown, fits: true })
    }
  })

  test('every error line in the server copy wraps inside the content box at its size, each word whole', async () => {
    await showLocalhostError()
    const form = formBox()
    const err = screen.getByTestId('server-error')
    // nothing caps its lines or cuts it to an ellipsis: a long line wraps
    expect(err.props.numberOfLines ?? 0).toBe(0)
    expect(err.props.ellipsizeMode).toBeUndefined()
    const s = flat(err)
    const size = n(s.fontSize)
    // never below the caption size, the app's smallest (design 5.0's text size)
    expect(size).toBeGreaterThanOrEqual(type.caption)
    const left = form.innerLeft + side(s, 'Left', 'margin') + side(s, 'Left', 'padding')
    const room =
      form.innerWidth -
      side(s, 'Left', 'margin') -
      side(s, 'Left', 'padding') -
      side(s, 'Right', 'margin') -
      side(s, 'Right', 'padding')
    expect(ERRORS).toContain(LOCALHOST)
    for (const text of ERRORS) {
      // its longest line: the whole line when it fits the room, else at most the room
      const longest = Math.min(textWidthAtMost(text, size), room)
      const right = Math.ceil(left + longest)
      // a word wider than the room would be broken in two
      const broken = text.split(' ').filter((word) => textWidthAtMost(word, size) > room)
      expect({ text, right, broken, fits: right <= CONTENT.width }).toEqual({
        text,
        right,
        broken: [],
        fits: true,
      })
    }
  })

  test('the title, the field, the hint, the longest error and Continue stack inside the 486 dp content box', async () => {
    await showLocalhostError()
    const form = formBox()
    /** A text's height in a box `width` dp wide: its lines, its padding and its margins. */
    const tall = (text: string, s: Record<string, unknown>, width: number) =>
      linesAt(text, n(s.fontSize), width) * line(s) +
      top(s, 'padding') +
      bottom(s, 'padding') +
      top(s, 'margin') +
      bottom(s, 'margin')

    // the frame: the title, its gap, then the body (the form)
    const titleEl = screen.getByTestId('tv-frame-title')
    const title = tall(String(titleEl.props.children), flat(titleEl), CONTENT.width)
    const frameGap = n(look('tv-frame').gap)

    // the form's parts: the field, the hint, the error and the action, its gap between each
    expect(screen.getByTestId('server-form').children).toHaveLength(4)
    const label = flat(screen.getByText('Server address'))
    const input = look('server-url')
    const field =
      line(label) +
      top(label, 'margin') +
      bottom(label, 'margin') +
      line(input) +
      top(input, 'padding') +
      bottom(input, 'padding') +
      2 * n(input.borderWidth)
    const hint = tall(COPY.hint, flat(screen.getByText(COPY.hint)), form.innerWidth)
    const errStyle = look('server-error')
    const error = Math.max(...ERRORS.map((text) => tall(text, errStyle, form.innerWidth)))
    const pill = look('server-continue')
    const words = flat(screen.getByText('Continue'))
    // Continue grows to 1.05 when focused (design 5.0): its grown height is room the form keeps
    const action =
      top(look('server-actions'), 'padding') +
      (line(words) + top(pill, 'padding') + bottom(pill, 'padding') + 2 * n(pill.borderWidth)) *
        focus.scale
    const s = form.style
    const formH =
      top(s, 'padding') + field + hint + error + action + 3 * n(s.gap) + bottom(s, 'padding')

    const used = title + frameGap + formH
    expect({ used: Math.ceil(used), room: CONTENT.height, fits: used <= CONTENT.height }).toEqual({
      used: Math.ceil(used),
      room: 486,
      fits: true,
    })
  })
})
