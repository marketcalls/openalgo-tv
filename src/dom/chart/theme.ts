// The chart's palette: the library's dark or light theme on the app's own surfaces. As on the v3
// chart boards, candles, wicks, volume and the last-price tag rise in profit green and fall in loss
// red, and only the trade layer (order lines) is BUY blue and SELL orange. OpenAlgo TV's cells have no Theme control of their own
// (no top bar), so the phone's keepAppPalette is not here: the grid takes this palette and nothing
// else sets one.
import { type ChartTheme, darkTheme, lightTheme } from 'openalgo-charts'
import { tokens } from '~/ui/v3-tokens'

export function chartTheme(scheme: 'dark' | 'light'): ChartTheme {
  const surface = tokens[scheme]
  const trade = tokens.trade[scheme]
  const theme: ChartTheme = {
    ...(scheme === 'dark' ? darkTheme : lightTheme),
    background: surface.background,
    axisText: surface.mutedForeground,
    // An opaque token: the widget derives its chrome from these colours, and the border tokens
    // carry an alpha.
    grid: surface.muted,
    upColor: trade.profit,
    downColor: trade.loss,
    wickUpColor: trade.profit,
    wickDownColor: trade.loss,
    lastPriceUp: trade.profit,
    lastPriceDown: trade.loss,
    buy: trade.buy,
    sell: trade.sell,
    profit: trade.profit,
    loss: trade.loss,
  }
  return theme
}
