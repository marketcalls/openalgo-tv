// Settings' look (Paper: "Settings / Live dark" a6Q8 and "Settings / Live light" a6QQ, with their
// Confirm, Signing out, Sign-out failed and Unreachable boards, OpenAlgo TV v3,
// 01MAAQMNPXNTXFDDQC797EG2Q9; component TvSettingsScreen). The literal values are the file's
// tokens as its computed styles name them: the screen on the canvas; each row's label in text-2
// and its value in text (the server address and the versions in the monospace role), a rule in
// the line colour under each row; the pills on the surface at rest and the raised ground focused,
// edged in the line colour, with the accent ring, their words 500 at rest and 600 focused (Sign
// out's in the loss colour); the sync time and the left-out lines in text-2; the error in loss at
// 500; the confirm question in text at 500; the notice's Continue the ink pill, its words on-ink;
// the hint line's keys bold in text, the actions in text-2 and the dots in text-3. Every word is
// 4.5:1 or more against what is behind it. The behaviour is pinned in test/appRoutes.test.tsx;
// the sizes stay the app's own dp.
// Lives under src/features: Expo Router treats every file under src/app as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import SettingsRoute from '~/app/(app)/settings'
import { ChartSyncContext } from '~/core/chartsync/contract'
import { PREFS_DEFAULTS, usePrefs } from '~/core/config/prefs'
import { SignedInProvider } from '~/features/account/context'
import { SETTINGS_COPY, SETTINGS_HINT, SETTINGS_SIGNING_OUT } from '~/features/account/copy'
import type { SignedInProfile } from '~/features/account/signedIn'
import { EMPTY_GRID, useGridStore } from '~/features/chart/gridStore'
import { ThemeProvider } from '~/ui/theme'
import { focus } from '~/ui/tokens'
import { expectLog, keepExpectedLogs } from './helpers/consoleLogs'
import { fakeChartSync } from './helpers/fakeChartSync'

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), back: jest.fn() }),
}))

// The services Settings reads: the version the server names, and the profile's own records (Sync
// now's desk). Nothing here is a token.
const mockServices = {
  profile: { get: () => ({ serverVersion: '2.0.3.9' }) },
  serverVersion: () => Promise.resolve('2.0.3.9'),
  storage: { del: () => Promise.resolve() },
}
jest.mock('~/core/services/services', () => ({
  ...jest.requireActual('~/core/services/services'),
  useServices: () => mockServices,
}))

// The sign-out's result, as the test sets it: held (signing out), failed, or OpenAlgo unreachable.
const mockSignOut = jest.fn<Promise<'revoked' | 'unreachable' | 'no_token'>, []>()
jest.mock('~/features/account/signOut', () => ({ signOut: () => mockSignOut() }))

const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number)
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

// The Paper values, per look (the file's tokens, hex as the screen reads them)
const PAPER = {
  light: {
    canvas: '#f5f5f5',
    surface: '#ffffff',
    raised: '#f6f6f6',
    line: '#e3e3e3',
    text: '#0f0f0f',
    text2: '#525252',
    text3: '#6e6e6e',
    ink: '#0f0f0f',
    onInk: '#fcfcfc',
    accent: '#c003a0',
    loss: '#cd1622',
  },
  dark: {
    canvas: '#040404',
    surface: '#0a0a0a',
    raised: '#131313',
    line: '#1e1e1e',
    text: '#f3f3f3',
    text2: '#ababab',
    text3: '#828282',
    ink: '#f3f3f3',
    onInk: '#0a0a0a',
    accent: '#f94ad3',
    loss: '#ff5e5e',
  },
} as const

const PROFILE = {
  restOrigin: 'http://192.168.1.10:5000',
  auth: { deviceName: 'OpenAlgo TV' },
} as unknown as SignedInProfile

/** The words a Text holds, its nested spans' words joined. */
const words = (id: string) => {
  const walk = (n: unknown): string =>
    typeof n === 'string' ? n : ((n as { children?: unknown[] }).children ?? []).map(walk).join('')
  return walk(screen.getByTestId(id))
}

type Node = { parent: Node | null; type: unknown; props: { style?: unknown } }

/** The nearest view above `el` that draws a bottom rule: the row it sits in. */
function rowOf(el: Node): Record<string, unknown> {
  for (let n = el.parent; n !== null; n = n.parent) {
    if (typeof n.type !== 'string') continue
    const style = flat(n)
    if (style.borderBottomWidth !== undefined) return style
  }
  return {}
}

/** The hint line's spans: each one's words, colour and weight. */
const hintSpans = () => {
  type Host = { children: unknown[]; props: { style?: unknown } }
  const spans: { text: string; color: unknown; fontWeight: unknown }[] = []
  // each host Text under the line whose children are words only is one span
  const walk = (n: Host) => {
    const kids = n.children ?? []
    if (kids.length > 0 && kids.every((k) => typeof k === 'string')) {
      const style = flat(n)
      spans.push({ text: kids.join(''), color: style.color, fontWeight: style.fontWeight })
      return
    }
    for (const k of kids) if (typeof k !== 'string') walk(k as Host)
  }
  for (const k of (screen.getByTestId('settings-hint') as unknown as Host).children) {
    if (typeof k !== 'string') walk(k as Host)
  }
  return spans
}

beforeEach(() => {
  keepExpectedLogs()
  mockSignOut.mockReset()
  useGridStore.setState({
    ...EMPTY_GRID,
    pick: null,
    panes: {
      p0: {
        id: 'p0',
        symbol: 'NIFTY',
        exchange: 'NSE_INDEX',
        interval: '5m',
        chartType: 'candlestick',
        studies: [],
        status: 'ready',
      },
    },
    order: ['p0'],
    dropped: [{ id: 'rsi_div', reason: 'script_error', pane: 'p0' }],
  })
})
afterEach(() => jest.restoreAllMocks())

describe.each(['light', 'dark'] as const)('Settings, Live %s', (scheme) => {
  const paper = PAPER[scheme]

  const renderIt = async () => {
    usePrefs.setState({ ...PREFS_DEFAULTS, theme: scheme })
    const sync = fakeChartSync({
      status: { kind: 'synced', asOf: null },
      syncedAt: Date.now() - 60_000,
      report: { drawingsLeftOnWeb: 3, skippedModules: [], panesOnWeb: 0, panesShown: 0 },
    })
    await render(
      <ThemeProvider>
        <SignedInProvider profile={PROFILE}>
          <ChartSyncContext.Provider value={sync}>
            <SettingsRoute />
          </ChartSyncContext.Provider>
        </SignedInProvider>
      </ThemeProvider>,
    )
    // the server's version arrives
    await act(async () => {})
  }

  test('the screen sits on the canvas, its title in the text colour', async () => {
    await renderIt()
    expect(flat(screen.getByTestId('screen')).backgroundColor).toBe(paper.canvas)
    expect(flat(screen.getByText(SETTINGS_COPY.title)).color).toBe(paper.text)
  })

  test('each row: the label in text-2, the value in text, a rule in the line colour under it', async () => {
    await renderIt()
    for (const label of [
      SETTINGS_COPY.server,
      SETTINGS_COPY.openalgo,
      SETTINGS_COPY.app,
      SETTINGS_COPY.theme,
      SETTINGS_COPY.chartSetup,
      SETTINGS_COPY.leftOut,
    ]) {
      const el = screen.getByText(label)
      expect({ label, color: flat(el).color }).toEqual({ label, color: paper.text2 })
      expect(contrast(paper.text2, paper.canvas)).toBeGreaterThanOrEqual(4.5)
      // the row holding it draws the rule
      const row = rowOf(el)
      expect({ label, borderBottomWidth: row.borderBottomWidth }).toEqual({
        label,
        borderBottomWidth: 1,
      })
      expect({ label, borderBottomColor: row.borderBottomColor }).toEqual({
        label,
        borderBottomColor: paper.line,
      })
    }
    for (const id of [
      'settings-server',
      'settings-openalgo',
      'settings-app',
      'settings-chart-setup',
    ]) {
      expect({ id, color: flat(screen.getByTestId(id)).color }).toEqual({ id, color: paper.text })
    }
    expect(contrast(paper.text, paper.canvas)).toBeGreaterThanOrEqual(4.5)
  })

  test('the server address and the versions are set in the monospace role', async () => {
    await renderIt()
    expect(screen.getByTestId('settings-openalgo')).toHaveTextContent('2.0.3.9')
    for (const id of ['settings-server', 'settings-openalgo', 'settings-app']) {
      expect({ id, fontFamily: flat(screen.getByTestId(id)).fontFamily }).toEqual({
        id,
        fontFamily: 'monospace',
      })
    }
    // the words of the chart's setup stay the sans
    expect(flat(screen.getByTestId('settings-chart-setup')).fontFamily).toBeUndefined()
  })

  test('the sync time and the left-out lines are text-2', async () => {
    await renderIt()
    expect(flat(screen.getByTestId('settings-chart-when')).color).toBe(paper.text2)
    const lines = screen.getAllByTestId(/^settings-left-out-\d+$/)
    expect(lines.map((n) => words(n.props.testID))).toEqual([
      'rsi_div (could not be compiled) on NIFTY',
      'Drawings on 3 instruments stayed on OpenAlgo web.',
    ])
    for (const n of lines) expect(flat(n).color).toBe(paper.text2)
  })

  test('a pill at rest: the surface, edged in the line colour, its words text at 500; Sign out in loss', async () => {
    await renderIt()
    for (const id of ['settings-theme', 'settings-sync-now', 'settings-sign-out']) {
      const pill = flat(screen.getByTestId(id))
      expect({ id, backgroundColor: pill.backgroundColor, borderColor: pill.borderColor }).toEqual({
        id,
        backgroundColor: paper.surface,
        borderColor: paper.line,
      })
    }
    const theme = flat(screen.getByText(scheme === 'dark' ? 'Dark' : 'Light'))
    expect(theme).toMatchObject({ color: paper.text, fontWeight: '500' })
    expect(flat(screen.getByText(SETTINGS_COPY.syncNow))).toMatchObject({
      color: paper.text,
      fontWeight: '500',
    })
    expect(flat(screen.getByText(SETTINGS_COPY.signOut))).toMatchObject({
      color: paper.loss,
      fontWeight: '500',
    })
    expect(contrast(paper.text, paper.surface)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(paper.loss, paper.surface)).toBeGreaterThanOrEqual(4.5)
  })

  test('a focused pill: the raised ground and the accent ring, its words at 600', async () => {
    await renderIt()
    await fireEvent(screen.getByTestId('settings-theme'), 'focus')
    const theme = flat(screen.getByTestId('settings-theme'))
    expect(theme).toMatchObject({
      backgroundColor: paper.raised,
      borderColor: paper.accent,
      borderWidth: focus.ringWidth,
    })
    expect(flat(screen.getByText(scheme === 'dark' ? 'Dark' : 'Light'))).toMatchObject({
      color: paper.text,
      fontWeight: '600',
    })
    await fireEvent(screen.getByTestId('settings-theme'), 'blur')
    await fireEvent(screen.getByTestId('settings-sign-out'), 'focus')
    expect(flat(screen.getByTestId('settings-sign-out'))).toMatchObject({
      backgroundColor: paper.raised,
      borderColor: paper.accent,
    })
    expect(flat(screen.getByText(SETTINGS_COPY.signOut))).toMatchObject({
      color: paper.loss,
      fontWeight: '600',
    })
    // blurred, the pill is at rest again
    expect(flat(screen.getByTestId('settings-theme'))).toMatchObject({
      backgroundColor: paper.surface,
      borderColor: paper.line,
    })
    expect(contrast(paper.text, paper.raised)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(paper.loss, paper.raised)).toBeGreaterThanOrEqual(4.5)
  })

  test('the hint line: the keys bold in text, the actions in text-2, the dots in text-3; its words unchanged', async () => {
    await renderIt()
    expect(words('settings-hint')).toBe(SETTINGS_HINT.theme)
    expect(flat(screen.getByTestId('settings-hint')).color).toBe(paper.text2)
    expect(hintSpans()).toEqual([
      { text: 'OK:', color: paper.text, fontWeight: '600' },
      { text: ' switch theme', color: paper.text2, fontWeight: undefined },
      { text: ' · ', color: paper.text3, fontWeight: undefined },
      { text: 'Down:', color: paper.text, fontWeight: '600' },
      { text: ' move', color: paper.text2, fontWeight: undefined },
      { text: ' · ', color: paper.text3, fontWeight: undefined },
      { text: 'Back:', color: paper.text, fontWeight: '600' },
      { text: ' return to chart', color: paper.text2, fontWeight: undefined },
    ])
    for (const ink of [paper.text, paper.text2, paper.text3]) {
      expect(contrast(ink, paper.canvas)).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('the confirm: the question in text at 500; Cancel and Sign out are pills as at rest', async () => {
    await renderIt()
    await fireEvent.press(screen.getByTestId('settings-sign-out'))
    expect(flat(screen.getByTestId('settings-confirm'))).toMatchObject({
      color: paper.text,
      fontWeight: '500',
    })
    expect(flat(screen.getByTestId('settings-cancel'))).toMatchObject({
      backgroundColor: paper.surface,
      borderColor: paper.line,
    })
    expect(flat(screen.getByText(SETTINGS_COPY.cancel))).toMatchObject({ color: paper.text })
    await fireEvent(screen.getByTestId('settings-confirm-sign-out'), 'focus')
    expect(flat(screen.getByTestId('settings-confirm-sign-out'))).toMatchObject({
      backgroundColor: paper.raised,
      borderColor: paper.accent,
    })
    expect(flat(screen.getByText(SETTINGS_COPY.signOut))).toMatchObject({
      color: paper.loss,
      fontWeight: '600',
    })
  })

  test('signing out: the words stay full strength (no dimming under 4.5:1), the hint says so', async () => {
    mockSignOut.mockReturnValue(new Promise(() => {}))
    await renderIt()
    await fireEvent.press(screen.getByTestId('settings-sign-out'))
    await fireEvent.press(screen.getByTestId('settings-confirm-sign-out'))
    expect(screen.getByText(SETTINGS_COPY.signingOut)).toBeTruthy()
    for (const id of ['settings-cancel', 'settings-confirm-sign-out']) {
      expect({ id, opacity: flat(screen.getByTestId(id)).opacity }).toEqual({
        id,
        opacity: undefined,
      })
    }
    expect(flat(screen.getByText(SETTINGS_COPY.cancel)).color).toBe(paper.text)
    expect(flat(screen.getByText(SETTINGS_COPY.signingOut)).color).toBe(paper.loss)
    expect(words('settings-hint')).toBe(SETTINGS_SIGNING_OUT)
    expect(hintSpans()).toEqual([
      { text: SETTINGS_SIGNING_OUT, color: paper.text2, fontWeight: undefined },
    ])
  })

  test('a failed sign-out: the error in loss at 500, 4.5:1 on the canvas', async () => {
    const failed = expectLog('warn', /sign-out failed/)
    mockSignOut.mockRejectedValue(new Error('keystore'))
    await renderIt()
    await fireEvent.press(screen.getByTestId('settings-sign-out'))
    await fireEvent.press(screen.getByTestId('settings-confirm-sign-out'))
    await act(async () => {})
    expect(failed).toHaveLength(1)
    expect(screen.getByTestId('settings-error')).toHaveTextContent(SETTINGS_COPY.failed)
    expect(flat(screen.getByTestId('settings-error'))).toMatchObject({
      color: paper.loss,
      fontWeight: '500',
    })
    expect(contrast(paper.loss, paper.canvas)).toBeGreaterThanOrEqual(4.5)
  })

  test('the unreachable notice: on the canvas, its words in text; Continue is the ink pill, its words on-ink at 600', async () => {
    mockSignOut.mockResolvedValue('unreachable')
    await renderIt()
    await fireEvent.press(screen.getByTestId('settings-sign-out'))
    await fireEvent.press(screen.getByTestId('settings-confirm-sign-out'))
    await act(async () => {})
    expect(flat(screen.getByTestId('screen')).backgroundColor).toBe(paper.canvas)
    expect(flat(screen.getByTestId('settings-unreachable')).color).toBe(paper.text)
    const pill = flat(screen.getByTestId('settings-continue'))
    expect(pill).toMatchObject({ backgroundColor: paper.ink, borderColor: paper.ink })
    expect(flat(screen.getByText(SETTINGS_COPY.continue))).toMatchObject({
      color: paper.onInk,
      fontWeight: '600',
    })
    expect(contrast(paper.onInk, paper.ink)).toBeGreaterThanOrEqual(4.5)
    // focused: the accent ring around the ink
    await fireEvent(screen.getByTestId('settings-continue'), 'focus')
    expect(flat(screen.getByTestId('settings-continue'))).toMatchObject({
      backgroundColor: paper.ink,
      borderColor: paper.accent,
      borderWidth: focus.ringWidth,
    })
    expect(words('settings-hint')).toBe(SETTINGS_HINT.continue)
    expect(hintSpans()).toEqual([
      { text: 'OK:', color: paper.text, fontWeight: '600' },
      { text: ' continue', color: paper.text2, fontWeight: undefined },
      { text: ' · ', color: paper.text3, fontWeight: undefined },
      { text: 'Back:', color: paper.text, fontWeight: '600' },
      { text: ' continue', color: paper.text2, fontWeight: undefined },
    ])
  })
})
