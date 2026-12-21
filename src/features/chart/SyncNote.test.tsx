// The chart's sync line in the v3 look (Paper OpenAlgo TV v3, "Chart / Live dark / Sync line" a6LM
// and "Chart / Live light / Sync line" a6MM, the TvStrip with tone info): the strip sits on the
// overlay ground with the line edge under it, a 4 px (2 dp) mark on the left edge in the info
// colour, the sentence in the text colour, and Sync now as the pill (raised fill at rest, the
// accent ring when focused). The literal values are pinned below for Live light and Live dark.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { spacing } from '~/ui/tokens'
import { tokens } from '~/ui/v3-tokens'
import type { GridControls } from './controls'
import { type SyncLine, SyncNote } from './SyncNote'

const controls: { value: GridControls | null } = { value: null }

jest.mock('./controls', () => ({
  useGridControls: () => controls.value,
}))

/** The literal v3 values the sync line takes, per look (Paper, the two Sync line boards). */
const LOOKS = {
  light: {
    overlay: '#ffffff', // overlay: the strip's ground
    line: '#e3e3e3', // line: the strip's bottom edge
    info: '#006c9d', // info: the mark on the left edge
    text: '#0f0f0f', // text: the sentence
    raised: '#f6f6f6', // raised: Sync now's fill at rest
    accent: '#c003a0', // accent: Sync now's focus ring
  },
  dark: {
    overlay: '#171717', // overlay: the strip's ground
    line: '#1e1e1e', // line: the strip's bottom edge
    info: '#6ec3eb', // info: the mark on the left edge
    text: '#f3f3f3', // text: the sentence
    raised: '#131313', // raised: Sync now's fill at rest
    accent: '#f94ad3', // accent: Sync now's focus ring
  },
} as const

const SENTENCE = 'Chart setup changed on OpenAlgo web. Select Sync now to see it.'
const LINE: SyncLine = { note: { line: SENTENCE, syncNow: true }, capped: null }

const flat = (el: { props: { style?: unknown } }) =>
  Object.assign({}, ...[el.props.style].flat(9)) as Record<string, unknown>

beforeEach(() => {
  usePrefs.setState(PREFS_DEFAULTS)
  controls.value = { syncNow: jest.fn() } as unknown as GridControls
})

describe.each(['dark', 'light'] as const)('%s', (scheme) => {
  const look = LOOKS[scheme]
  beforeEach(() => usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme }))

  const show = async (line: SyncLine = LINE) =>
    await render(
      <ThemeProvider>
        <SyncNote line={line} />
      </ThemeProvider>,
    )

  test('the strip sits on the overlay ground over the line edge, with the info mark on its left edge', async () => {
    await show()
    expect(flat(screen.getByTestId('chart-sync-line'))).toMatchObject({
      backgroundColor: look.overlay,
      borderColor: look.line,
      borderBottomWidth: 1,
      paddingLeft: 0,
    })
    expect(flat(screen.getByTestId('chart-sync-mark'))).toMatchObject({
      width: spacing.xs,
      backgroundColor: look.info,
    })
    expect(tokens.roles[scheme].overlay).toBe(look.overlay)
    expect(tokens.roles[scheme].info).toBe(look.info)
  })

  test('the sentence is in the text colour and Sync now is the raised pill with its words', async () => {
    await show()
    expect(screen.getByTestId('chart-sync-text').props.children).toBe(SENTENCE)
    expect(flat(screen.getByTestId('chart-sync-text')).color).toBe(look.text)
    expect(flat(screen.getByTestId('chart-sync-now'))).toMatchObject({
      backgroundColor: look.raised,
    })
  })

  test('focused, Sync now takes the accent ring', async () => {
    await show()
    await fireEvent(screen.getByTestId('chart-sync-now'), 'focus')
    expect(flat(screen.getByTestId('chart-sync-now')).borderColor).toBe(look.accent)
  })

  test('a line with only the cap keeps its inset and no mark', async () => {
    await show({ note: null, capped: { shown: 4, onWeb: 8 } })
    expect(flat(screen.getByTestId('chart-sync-line')).paddingLeft).toBe(spacing.md)
    expect(screen.queryByTestId('chart-sync-mark')).toBeNull()
    expect(screen.queryByTestId('chart-sync-now')).toBeNull()
  })
})
