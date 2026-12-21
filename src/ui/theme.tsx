import { createContext, type ReactNode, useContext } from 'react'
import { usePrefs } from '~/core/config/prefs'
import { type Palette, type TradePalette, tokens } from './v3-tokens'

// OpenAlgo TV: dark by default and no system scheme (the TV reports none); the analyzer and
// status palettes are not copied (docs/shared-from-mobile.md).

// The tokens are literal-typed per scheme; the theme exposes plain colour strings.
type Colors<T> = { [K in keyof T]: string }

export type Scheme = 'light' | 'dark'

export type Theme = {
  scheme: Scheme
  /** The palette for the resolved scheme. */
  c: Colors<Palette>
  trade: Colors<TradePalette>
  /**
   * The focus ring colour, what Focusable draws when no `ringColor` is passed: the v3 accent
   * (`c.ring`; Live light #c003a0, Live dark #f94ad3), as the OpenAlgo TV v3 boards draw every
   * focus ring, so every focusable shows the same ring. It is 3:1 or more against the canvas,
   * surface, raised and overlay grounds of its look. A chart pane the remote is inside keeps the
   * same colour in a wider ring (6 dp against 3 dp, `ENTERED_RING` in PaneOverlay).
   */
  focus: string
}

export function buildTheme(scheme: Scheme): Theme {
  return {
    scheme,
    c: tokens[scheme],
    trade: tokens.trade[scheme],
    focus: tokens[scheme].ring,
  }
}

/** The stored preference is the scheme. */
export function resolveScheme(pref: Scheme): Scheme {
  return pref
}

const ThemeContext = createContext<Theme>(buildTheme('dark'))

export function ThemeProvider({ children }: { children: ReactNode }) {
  const pref = usePrefs((s) => s.theme)
  return (
    <ThemeContext.Provider value={buildTheme(resolveScheme(pref))}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): Theme {
  return useContext(ThemeContext)
}
