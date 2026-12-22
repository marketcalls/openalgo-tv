# OpenAlgo TV: BDD specification

The behaviour of **OpenAlgo TV 0.2.1** as Gherkin scenarios, one feature file per product area. Each scenario is traced
to a requirement in the [PRD](../PRD.md) and to the tests that cover it. The files are a specification, not an
executable suite: the repository has no Cucumber runner, and the tests named in the tags are the checks that run.

## Layout

| File | PRD section | Requirements |
|---|---|---|
| [onboarding.feature](onboarding.feature) | 5.1 Onboarding and the server address | TV-ON-01 to 08 |
| [sign-in.feature](sign-in.feature) | 5.2 Sign in with a code | TV-SI-01 to 08 |
| [chart-screen.feature](chart-screen.feature) | 5.3 The chart screen | TV-CH-01 to 17 |
| [intervals-and-chart-types.feature](intervals-and-chart-types.feature) | 5.4 Intervals, 5.5 Chart types | TV-IV-01 to 04, TV-CT-01 and 02 |
| [indicators.feature](indicators.feature) | 5.6 Indicators | TV-IN-01 to 07 |
| [layouts.feature](layouts.feature) | 5.7 Layouts | TV-LY-01 to 06, and TV-PF-01's four-pane memory check |
| [chart-sync.feature](chart-sync.feature) | 5.8 Chart sync from OpenAlgo web | TV-SY-01 to 07 |
| [watchlist.feature](watchlist.feature) | 5.9 Watchlist tiles and market depth | TV-WL-01 to 09 |
| [symbol-search.feature](symbol-search.feature) | 5.10 Symbol search | TV-SR-01 to 06 |
| [option-chain.feature](option-chain.feature) | 5.11 Option chain | TV-OC-01 to 10 |
| [settings.feature](settings.feature) | 5.12 Settings | TV-ST-01 to 07 |
| [live-data.feature](live-data.feature) | 5.13 Live data, 6.7 Markets | TV-LD-01 to 08, TV-MK-01 |
| [remote-and-readability.feature](remote-and-readability.feature) | 6.1 to 6.4, 6.6 | TV-UX-01 to 05, TV-RD-01 and 02, TV-CO-01 and 02, TV-PF-01 to 04, TV-RL-01 to 03 |
| [security.feature](security.feature) | 6.5 Security | TV-SE-01 to 07 |
| [distribution.feature](distribution.feature) | 7 Distribution and release | TV-DS-01 to 05 |

Every one of the PRD's 128 requirements has at least one scenario.

## Conventions

- **Language.** Plain Gherkin: `Feature`, `Background`, `Scenario`, `Scenario Outline` with `Examples`, and `Given`,
  `When`, `Then`, `And`, `But`. Quoted text in a step is the app's own words, as the code writes them; where the words
  carry a value (a symbol, a time), the step says "followed by" the value.
- **Placeholders.** `<tv-ip>` and `<version>` in a plain scenario are what the reader fills in. In a `Scenario Outline`,
  `<name>` is a column of its `Examples`.
- **Addresses.** No server address appears except `demo.openalgo.in`; home-network hosts are named by their range.
- **The remote.** Keys are named as the hint lines name them: Up, Down, Left, Right, OK, Back, Menu, Play/Pause, Page Up
  and Page Down (the channel keys), Done (the TV keyboard's).

### Tags

Each scenario carries its requirement ID and at least one coverage tag.

| Tag | Meaning |
|---|---|
| `@TV-<area>-<nn>` | The PRD requirement the scenario specifies |
| `@unit:<path>` | A Jest test file (`npm test`) that checks this behaviour |
| `@script:<path>` | A build-script test (`node --test`, `npm run test:scripts`) that checks it |
| `@manual` | Checked only on a real TV or a real release (the reference TV, the Play Store, the published asset), as the design or the release notes record it |
| `@code:<path>` | Traced to the code only: no test covers it yet, or, beside a test tag, the part of the scenario that test does not check. Each is listed in the PRD's section 10 |

Paths are relative to the repository root. A scenario may carry several tags; every path in a tag exists at `v0.2.1`.

## Counts

| | Scenarios |
|---|---|
| All scenarios (outlines counted once) | 280 |
| With a `@unit:` tag | 256 |
| With a `@script:` tag | 20 (7 of them also `@unit:`) |
| With any test tag (`@unit:` or `@script:`) | 269 |
| With `@manual` | 10 (8 of them `@manual` only) |
| With `@code:` only | 3 |

## Coverage

| Feature file | Scenarios | Requirements | Main covering tests | `@manual` |
|---|---|---|---|---|
| [onboarding.feature](onboarding.feature) | 23 | ON 8 | `src/features/onboarding/` (screens, flow, copy, serverLook, deviceLook, noticeFit and the notice looks), `src/core/config/urlRules.test.ts`, `src/core/auth/discovery.test.ts`, `test/appRoutes.test.tsx`, `test/signInCycle.test.tsx` | 1 |
| [sign-in.feature](sign-in.feature) | 22 | SI 8 | `src/features/onboarding/` (device, devicePoll, deviceLook), `src/core/auth/` (tv, wire, kit, session, tokenStore), `src/core/credentials/status.test.ts`, `src/ui/QrCode.test.tsx`, `src/core/services/services.test.ts` | 1 |
| [chart-screen.feature](chart-screen.feature) | 38 | CH 17 | `src/features/chart/` (screen, remote, PaneOverlay, overlay, TopBar, ChartToolbar, SyncNote, keepAwake, gateway, copy), `src/dom/chart/` (grid, navigate, paneFit, statusFit, countdown), `src/ui/tv/focusAsk.test.ts`, `scripts/patch-dom-webview.test.mjs` | 0 |
| [intervals-and-chart-types.feature](intervals-and-chart-types.feature) | 10 | IV 4, CT 2 | `src/features/chart/paneMenu.test.tsx`, `src/dom/chart/` (chart, grid, lookback, paneFeeds) | 0 |
| [indicators.feature](indicators.feature) | 16 | IN 7 | `src/features/chart/` (paneMenu, copy), `src/dom/chart/` (chart, grid, setup, openscript), `test/appRoutes.test.tsx` | 0 |
| [layouts.feature](layouts.feature) | 13 | LY 6, PF 1 | `src/features/chart/` (layoutMenu, layouts, screen), `src/dom/chart/grid.test.ts`, `src/core/chartsync/projectGrid.test.ts`, `test/contract/projectGrid.contract.test.ts` | 1 |
| [chart-sync.feature](chart-sync.feature) | 17 | SY 7 | `src/core/chartsync/` (controller, projectGrid, schemas, modules), `src/features/chart/` (tvDesk, screen, copy, SyncNote, paneMenu), `src/core/http/conditional.test.ts`, `src/core/services/services.test.ts` | 0 |
| [watchlist.feature](watchlist.feature) | 21 | WL 9 | `src/features/watchlist/` (watchlist, model, depth, seed, layout), `src/core/watchlists/` (controller, schemas, contract), `src/ui/tv/useRested.test.tsx` | 0 |
| [symbol-search.feature](symbol-search.feature) | 12 | SR 6 | `src/features/chart/search.test.tsx`, `src/market/instruments/useSymbolSearch.test.tsx`, `src/ui/tv/TvTextField.test.tsx`, `scripts/no-voice-input.test.mjs` | 1 |
| [option-chain.feature](option-chain.feature) | 26 | OC 10 | `src/features/optionchain/` (optionchain, useOptionChain, model), `src/market/options/` (target, expiry), `scripts/no-orders.test.mjs` | 0 |
| [settings.feature](settings.feature) | 17 | ST 7 | `test/appRoutes.test.tsx`, `test/settingsLook.test.tsx`, `src/features/account/signOut.test.ts`, `src/features/chart/keepAwake.test.tsx` | 0 |
| [live-data.feature](live-data.feature) | 23 | LD 8, MK 1 | `src/core/realtime/` (wsClient, polling, marketHours), `src/core/http/` (scheduler, client), `src/core/services/services.test.ts`, `src/dom/chart/` (liveCandles, grid), `src/market/chart/` (calendar, marketOpen) | 0 |
| [remote-and-readability.feature](remote-and-readability.feature) | 20 | UX 5, RD 2, CO 2, PF 4, RL 3 | `src/ui/tv/` (Focusable, TvButton, TvHint, Screen, TvFrame, WindowedRows), `src/ui/` (focusRing, v3-tokens, theme), `src/core/realtime/` (useLive, tickStore), `scripts/check-bundles.test.mjs` | 3 |
| [security.feature](security.feature) | 10 | SE 7 | `src/core/auth/` (tv, scopes, tokenStore, session), `src/features/chart/` (tvDesk, screen), `src/dom/web/web.test.ts`, `src/dom/bridge/domHost.test.tsx`, `scripts/` (boundaries, no-orders, no-voice-input, patch-dom-webview, check-bundle-keys, tv-check) | 1 |
| [distribution.feature](distribution.feature) | 12 | DS 5 | `scripts/` (release, release-docs, install-tv, expo-check), `test/config.test.ts` | 2 |

The full list of tests behind a scenario is in its tags.

## What `@manual` covers

The repository has no e2e flows yet (design 11; ruling M3-R6). These checks were done by hand on the reference TV (the
owner's Xiaomi MiTV-MOOQ0, Android TV 10, 32-bit ARM, 1,842 MB) or on a real release:

- the first-time walk with the remote alone (onboarding, and the remote-first scenario);
- approving the code from a phone with the QR code;
- the remote's microphone key opening the TV's own Assistant;
- reading the screens from about 3 m;
- memory at four panes over a 30-minute soak, read with `scripts/tv-check.mjs mem` (also in `layouts.feature`);
- signing a lost TV out from OpenAlgo web's Connected devices page;
- the published asset's SHA-256, and the install from the Play Store.

## Keeping it true

Change a scenario in the same commit as the behaviour it describes, and keep its tags pointing at the tests that check
it. A scenario whose behaviour has no test yet is tagged `@code:` and listed in the PRD's section 10 until a test covers
it.
