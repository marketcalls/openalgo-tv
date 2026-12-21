import { tokens } from './v3-tokens'

// Pinned to the Paper file "OpenAlgo Mobile v3" (Foundations). If the design changes, change both.
describe('v3 palette', () => {
  it('matches the Paper values for the two looks', () => {
    expect(tokens.roles.light.canvas).toBe('#f5f5f5')
    expect(tokens.roles.light.surface).toBe('#ffffff')
    expect(tokens.roles.light.accent).toBe('#c003a0')
    expect(tokens.roles.dark.canvas).toBe('#040404')
    expect(tokens.roles.dark.surface).toBe('#0a0a0a')
    expect(tokens.roles.dark.accent).toBe('#f94ad3')
  })

  it('uses v3 blue for buy and orange for sell, and green and red for profit and loss', () => {
    expect(tokens.trade.light.buy).toBe('#1957d2')
    expect(tokens.trade.light.sell).toBe('#c14900')
    expect(tokens.trade.dark.buy).toBe('#5ea1ff')
    expect(tokens.trade.dark.sell).toBe('#fe973b')
    expect(tokens.trade.light.profit).toBe('#007a34')
    expect(tokens.trade.light.loss).toBe('#cd1622')
    expect(tokens.trade.dark.profit).toBe('#3ddf7d')
    expect(tokens.trade.dark.loss).toBe('#ff5e5e')
  })

  it('keeps the names the screens already use', () => {
    expect(tokens.light.background).toBe(tokens.roles.light.surface)
    expect(tokens.dark.foreground).toBe(tokens.roles.dark.text)
    expect(tokens.light.destructive).toBe(tokens.roles.light.loss)
    expect(tokens.status.dark.warning).toBe(tokens.roles.dark.warning)
  })
})
