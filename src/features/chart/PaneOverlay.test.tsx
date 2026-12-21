// The chart's pane overlays wear the v3 chart board's rings (Paper OpenAlgo TV v3, Chart page: the
// pane's 'Focus ring', 3 dp, and 'Ring, remote inside', 6 dp, both in the look's accent). The values
// are pinned literally for Live light and Live dark, so a palette change shows here.
import { fireEvent, render, screen } from '@testing-library/react-native'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { ThemeProvider } from '~/ui/theme'
import { focus } from '~/ui/tokens'
import { type GridStore, useGridStore } from './gridStore'
import { PaneOverlay } from './PaneOverlay'

const HOST = { width: 960, height: 540 }
const CELLS = [
  { id: 'p0', x: 0, y: 0, w: 480, h: 270 },
  { id: 'p1', x: 480, y: 0, w: 480, h: 270 },
]
const VIEWPORT = { w: 960, h: 540 }

/** A style array flattened to one object, as the screen tests read them. */
const flat = (n: { props: Record<string, unknown> }) =>
  Object.assign({}, ...[n.props.style].flat(9)) as Record<string, unknown>

function setScheme(scheme: 'light' | 'dark') {
  usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme })
}

async function renderOverlay(props: { entered?: string | null } = {}) {
  return await render(
    <ThemeProvider>
      <PaneOverlay host={HOST} {...props} />
    </ThemeProvider>,
  )
}

beforeEach(() => {
  useGridStore.setState({
    cells: CELLS,
    viewport: VIEWPORT,
    active: 'p0',
    asked: null,
  } as Partial<GridStore>)
})

afterEach(() => {
  useGridStore.setState({ cells: [], viewport: null } as Partial<GridStore>)
})

describe.each([
  // The Paper chart board's accent: Live dark #F94AD3, Live light #C003A0.
  ['dark', '#f94ad3'],
  ['light', '#c003a0'],
] as const)('pane rings in Live %s', (scheme, accent) => {
  beforeEach(() => setScheme(scheme))

  test('the focused pane shows the 3 dp ring in the accent, and the cover too', async () => {
    await renderOverlay()
    const cell = screen.getByTestId('pane-overlay-p1')
    expect(flat(cell).borderColor).toBe('transparent')
    await fireEvent(cell, 'focus')
    expect(flat(screen.getByTestId('pane-overlay-p1'))).toMatchObject({
      borderWidth: focus.ringWidth,
      borderColor: accent,
    })
    expect(focus.ringWidth).toBe(3)
  })

  test('the pane the remote is inside shows the 6 dp ring in the accent', async () => {
    await renderOverlay({ entered: 'p0' })
    await fireEvent(screen.getByTestId('pane-entered-p0'), 'focus')
    expect(flat(screen.getByTestId('pane-entered-p0'))).toMatchObject({
      borderWidth: 6,
      borderColor: accent,
    })
  })

  test('the cover (no cell reported yet) rings in the accent', async () => {
    useGridStore.setState({ cells: [], viewport: null } as Partial<GridStore>)
    await renderOverlay()
    await fireEvent(screen.getByTestId('pane-overlay'), 'focus')
    expect(flat(screen.getByTestId('pane-overlay'))).toMatchObject({
      borderWidth: focus.ringWidth,
      borderColor: accent,
    })
  })
})
