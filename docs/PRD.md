# OpenAlgo TV: Product Requirements Document

**Describes:** OpenAlgo TV **0.2.1** as it ships: package `in.openalgo.tv`, version code 5, tag `v0.2.1` on `main`'s
merge commit `50429e8` (21 Dec 2026) · **Written:** 22 Dec 2026 · **Companion:** the BDD specification in
[docs/bdd/](bdd/README.md) · **Repository:** `marketcalls/openalgo-tv` (AGPL-3.0)

This document says what the app does, for whom, on what, and how each behaviour is verified. It is written from the
code, the tests and the release notes. The design ([docs/superpowers/specs/2026-11-30-openalgo-tv-design.md](superpowers/specs/2026-11-30-openalgo-tv-design.md))
records intent and the rulings behind each choice; where the code and the design differ, this document follows the
code and says so in [section 10](#10-differences-and-items-not-confirmed).

**How to read a requirement.** Each one has an ID (`TV-<area>-<nn>`), a statement, acceptance criteria, the source files
that implement it, and the tests that cover it. Test paths are relative to the repository root. Jest tests run with
`npm test`; the build-script tests (`scripts/*.test.mjs`) run with `npm run test:scripts`. "Manual" means a check on a
real TV, recorded in the design or the release notes; the repository has no e2e flows yet.

**Words used.** *The TV* is the app on the television. *OpenAlgo web* is the trader's own OpenAlgo server's web app,
whose `/trading` page holds the chart setup. *A pane* is one chart in the grid. *The active pane* is the pane the focus
was last on (the first pane before any focus). *The desk* is the TV's own copy of its chart changes. *An app open* is a
cold start, or a return to the app after two minutes or more away. Sizes are in dp at a 960 x 540 dp screen; memory
figures are in MB of 1,000 kB, as the design measures them.

## Contents

1. [Summary and positioning](#1-summary-and-positioning)
2. [Problem, goals and non-goals](#2-problem-goals-and-non-goals)
3. [Users and the living-room context](#3-users-and-the-living-room-context)
4. [Platform, server contract and compatibility](#4-platform-server-contract-and-compatibility)
5. [Functional requirements](#5-functional-requirements)
6. [Non-functional requirements](#6-non-functional-requirements)
7. [Distribution and release](#7-distribution-and-release)
8. [Known limits, out of scope and future work](#8-known-limits-out-of-scope-and-future-work)
9. [Glossary and version history](#9-glossary-and-version-history)
10. [Differences and items not confirmed](#10-differences-and-items-not-confirmed)

## 1. Summary and positioning

OpenAlgo TV puts a trader's OpenAlgo charts on a television. It is a **charting-only** app for Android TV and Google TV,
driven by the TV remote, for the trader's own self-hosted OpenAlgo server. OpenAlgo is a full self-hosted trading
ecosystem; OpenAlgo TV is its big-screen viewer.

The TV signs in once with a short code the trader approves on OpenAlgo web, so no API key is typed or stored on the TV.
It then opens straight to the chart layout the trader set up on OpenAlgo web `/trading` (up to four live panes with
their indicators, OpenScript studies, chart settings and drawings), and adds the trader's web watchlists as live tiles
with a market depth panel, an option chain with Greeks, and a typed symbol search.

**It places no orders.** The app never places, modifies or cancels an order and shows no control that could. It asks
the server for market data and the chart setup only (`read:market read:charts`), never account data or trading.

## 2. Problem, goals and non-goals

### 2.1 Problem

A trader wants their markets on the big screen beside the desk, without a PC attached to it, and without typing a
64-character API key on a remote. A TV browser cannot drive OpenAlgo web's `/trading` with a remote, and a web session
is not a device sign-in. The design's section 4 compares the options; the app is built on the phone app's stack (Expo
58 with react-native-tvos 0.88.1) so sign-in, chart sync, live data and the chart page are shared with OpenAlgo Mobile.

### 2.2 Goals (as shipped in 0.2.1)

1. Sign in with OpenAlgo's device sign-in: a code and a QR code on the TV, approved on OpenAlgo web.
2. The chart: openalgo-charts 2.7.5 with the chart setup synced one way from OpenAlgo web: the web layout's panes (up to
   four), their symbols, intervals, chart types, studies and settings, chart settings, interval favourites and drawings.
3. Indicators: the 113 built-ins of openalgo-charts and the trader's OpenScript studies, added, removed and set with the
   remote.
4. Watchlists: the web's own lists, read-only, as live tiles with a market depth panel for the focused tile.
5. Option chain: an underlying and an expiry, 21 strikes around the ATM with LTP, change, OI, IV and the server's
   Greeks; any leg opens its chart.
6. Live data over the OpenAlgo WebSocket, with REST polling when the socket cannot be had.
7. Everything reachable with the D-pad, OK and Back alone, readable from the sofa.

### 2.3 Non-goals

- Orders of any kind, positions, holdings, funds, order books, GTT, baskets, strategies, alerts.
- Creating or editing drawings on the TV (the web's drawings are shown, read-only).
- Writing anything back to the server: chart setup and watchlists flow one way, from the web.
- Custom JavaScript indicators (the server lists them as not for devices).
- Replay, backtest, the OpenScript editor, data export, snapshots.
- Apple TV, phones and tablets (the APK declares itself TV-only).
- In-app voice search (built, then removed at the owner's request: ruling M2-R21).

### 2.4 Anti-goals (the app fails if any of these happens, even if it works)

- The device token or any key reaches the chart's WebView, a bridge message, a log or a backup.
- The app asks for the trading scope, or shows any control that could place an order.
- A screen leaves the remote with no visible focus, or a place the remote cannot leave.
- A low-memory TV stutters or is killed with the web layout open: the grid is capped first (TV-PF-01).

## 3. Users and the living-room context

**The trader.** Runs their own OpenAlgo server, at home or on an https domain, and has already set up charts and
watchlists on OpenAlgo web. Wants to watch, not trade, on the TV. May be an admin of the server too (the onboarding
screens tell an admin where to turn device sign-in on).

**Anyone else in the room.** The owner's bar (design 5.0, owner 2026-12-01): "make the UI experience beautiful and even
kids should be able to handle it easily". Every screen is held to it.

**The context.**

- **The remote is the only input.** Arrows, OK (Select) and Back reach everything. Menu, Play/Pause and the channel keys
  (Page Up and Page Down) are shortcuts only; no long press or hidden key is ever needed. The remote's search and
  microphone keys belong to the TV's own Assistant, not the app.
- **Viewed from about 3 m.** Large type, one unmistakable focus ring, one plain hint line saying what the keys do.
- **Left on all day.** The screen stays awake over live prices; the TV's screensaver runs everywhere else.
- **The TV is modest hardware.** The reference TV (the owner's Xiaomi MiTV-MOOQ0 on Android TV 10, API 29) is 32-bit
  ARM only, with 1,842 MB of memory, and runs the WebView's renderer in the app's own process.

## 4. Platform, server contract and compatibility

### 4.1 The TV

| Item | What ships | Where it is set or checked |
|---|---|---|
| Devices | Android TV and Google TV. The APK declares leanback required and touchscreen not required, a LEANBACK_LAUNCHER activity and a TV banner, so it opens from the TV home screen | `app.config.ts` (`@react-native-tvos/config-tv`, `isTV`, `androidTVRequired`); CI's APK check and `scripts/check-aab.mjs` |
| Android version | Supported on **Android TV 10 or later** (checked on one TV, Android TV 10). The APK itself installs from Android 7.0 (0.1.0 notes); the app's config sets no `minSdk` of its own | README Requirements; `docs/releases/v0.1.0.md` |
| Target SDK | API 36 (Android 16), Google Play's floor for updates | `scripts/lib/release.mjs` `PLAY_MIN_TARGET_SDK`; `scripts/release.test.mjs` |
| Processors | ARM only: `armeabi-v7a` (32-bit, as on the reference TV) and `arm64-v8a`, with 16 KB memory pages on arm64. x86 TVs are not supported | `.github/actions/android-build/action.yml`; `scripts/check-aab.mjs` |
| WebView | Android System WebView 120 or later. **The app does not check the WebView's version**; the README says how to check it | README Requirements |
| Memory | Reference TV: 1,842 MB in all; the 4-pane chart must stay at or under 420 MB of app plus renderer memory (TV-PF-01) | design 6.3 |
| Screen | Landscape, laid out for 960 x 540 dp inside the TV safe area (48 dp at the sides, 27 dp top and bottom) | `src/ui/tv/box.ts`, `Screen.tsx`, `TvFrame.tsx` |
| Permissions | `RECORD_AUDIO`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `READ_MEDIA_IMAGES` and `SYSTEM_ALERT_WINDOW` are blocked; `allowBackup` is false | `app.config.ts`; `test/config.test.ts` |
| Theme | Dark by default; light on request | `src/core/config/prefs.ts`, `src/ui/theme.tsx` |

### 4.2 The server

| Item | What the TV needs | Where it is decided |
|---|---|---|
| OpenAlgo version | **OpenAlgo 2.0.3.7 or later** with device sign-in turned on under Admin, Device sign-in (it is off on every install). **2.0.3.9 or later for web watchlists**; older servers show a default list. Discovery is the gate, not the version: a server whose discovery answers is signed in to whatever version it names | `src/core/config/constants.ts` (`MIN_SERVER_VERSION`), `src/features/onboarding/flow.ts` |
| Discovery | `GET /.well-known/openalgo-device`, keyless. It must name device sign-in on, a version this app reads, bearer auth for `/api/v1`, its sign-in URLs on the address the trader typed, and the Market data scope; a `clients_supported` list, when it sends one, must name `openalgo-tv`. Optional blocks: `chart_sync` (chart sync) and `watchlists` (2.0.3.9). It is read afresh each time the app asks (the server step, and the session's and the watchlists' re-checks); the phone's 24-hour cache, `createAvailabilityCache`, is copied but unused | `src/core/auth/discovery.ts` |
| Server version | Read from the keyless `/auth/app-info` (discovery's version is major.minor only) | `src/features/onboarding/flow.ts`; `src/core/services/services.tsx` |
| Proxy | Behind nginx, Cloudflare or another proxy, `/.well-known/openalgo-device` and `/oauth/device/` must reach OpenAlgo | `docs/releases/v0.1.0.md` Setup |
| Account | The OpenAlgo account needs an API key on the web's API Key page; signed-in devices use it on the server and never see it | `docs/releases/v0.1.0.md` Setup |

### 4.3 Device sign-in and scopes

- The TV signs in as the OpenAlgo device client `openalgo-tv` ("OpenAlgo TV"), named on the server's Connected devices
  page as `OpenAlgo TV (<model>)`, at most 40 characters of ASCII letters, digits, spaces and `-_.()'`.
- It asks for **`read:market read:charts`**, of the scopes the server offers (`TV_SCOPES`). It never asks for
  `read:account` or `write:orders`. `read:market` is required; an approval without it is revoked at once. Without
  `read:charts` the TV still signs in and charts, but chart sync and web watchlists say the device was not given Charts.
- The sign-in follows RFC 8628 (device authorization): a user code and a QR code of the server's
  `verification_uri_complete`, approved on OpenAlgo web `/device`.
- Token lifetimes are the server's (design 3): access tokens last 15 minutes, refresh tokens 30 days and rotate; a sign-in
  unused for 30 days ends, and changing the OpenAlgo password signs out every device (0.1.0 notes).

### 4.4 Network: home network and the internet

- **Home network, http allowed:** `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `100.64.0.0/10` and
  `*.local` hosts. An address typed without a scheme on one of these is `http://` with port 5000 when none is given. The
  app is built with cleartext traffic enabled; the URL rule in app code is what limits http to these hosts.
- **The internet, https only:** any other host must be `https://` (for example `https://demo.openalgo.in`); plain http to
  it is refused with "This address needs https. http is allowed only on your home network."
- **Never the TV itself:** `localhost` and `127.x` are refused in a release build ("localhost is this TV, not your PC").
- **The live feed address** is the one the server's discovery names (`websocket.url`), checked by the same rules
  (`ws://` on a home host, `wss://` otherwise). With no usable feed address the TV polls.
- **Polling pace** depends on where the server is: "home" for home and dev hosts, "tunnel" for the rest (TV-LD-03).

### 4.5 Live feed and polling

One WebSocket per server, authenticated with the device's access token, carries quotes and depth. It never asks for
the order stream (the TV holds no account scope). When the socket cannot be had, REST polling fills the same tick
store (TV-LD-01 to TV-LD-05).

### 4.6 OpenAlgo Desktop

OpenAlgo Desktop 1.0.x has no device sign-in yet. The TV tells it from OpenAlgo web by discovery's `product` field, else
app-info's `product`, else a three-part version with major 1, and shows the "not yet" screen (TV-ON-07). Should Desktop
later offer discovery with device sign-in off, the device-off screen names Desktop's Admin page instead of web's.

### 4.7 Code shared with OpenAlgo Mobile

Sign-in, discovery, Desktop detection, tokens, the HTTP client, the live feed and its polling fallback, chart sync and
the chart page are copied from openalgo-mobile and recorded file by file in
[docs/shared-from-mobile.md](shared-from-mobile.md).

## 5. Functional requirements

Requirements by area:

| Area | Prefix | Count |
|---|---|---|
| 5.1 Onboarding and the server address | TV-ON | 8 |
| 5.2 Sign in with a code | TV-SI | 8 |
| 5.3 The chart screen | TV-CH | 17 |
| 5.4 Intervals | TV-IV | 4 |
| 5.5 Chart types | TV-CT | 2 |
| 5.6 Indicators | TV-IN | 7 |
| 5.7 Layouts | TV-LY | 6 |
| 5.8 Chart sync from OpenAlgo web | TV-SY | 7 |
| 5.9 Watchlist tiles and market depth | TV-WL | 9 |
| 5.10 Symbol search | TV-SR | 6 |
| 5.11 Option chain | TV-OC | 10 |
| 5.12 Settings | TV-ST | 7 |
| 5.13 Live data | TV-LD | 8 |
| **Functional total** | | **99** |

Non-functional and release requirements (sections 6 and 7): TV-UX 5, TV-RD 2, TV-CO 2, TV-PF 4, TV-SE 7, TV-RL 3, TV-MK 1
and TV-DS 5, so **128 requirements in all**. Each has at least one scenario in [docs/bdd/](bdd/README.md).

### 5.1 Onboarding and the server address

**Remote on the onboarding screens.** These screens draw no hint line (each passes an empty hint to `TvFrame`). The
server screen's field has the first focus; OK raises the TV keyboard and its Done key, or Continue, checks the address.
The notice screens (device sign-in off, not ready, update, Desktop) give Check again the first focus, with Change
server beside it; they handle no Back of their own, so Back is the navigation stack's and returns to the server step.

#### TV-ON-01 A TV with no finished sign-in opens the server step

- **Statement.** On a cold start the app reads the stored profile and sign-in. With no profile, no finished sign-in, or a
  profile whose tokens are gone, it opens the server address step; a signed-in TV opens the chart (TV-CH-01).
- **Acceptance.** No profile opens `/server`. A profile whose tokens were deleted opens `/server`. A sign-in that ends
  while the app runs (the server revoked it) sends the TV to `/server` (TV-SI-08).
- **Source.** `src/app/(app)/_layout.tsx`, `src/features/account/context.tsx`, `src/features/account/signedIn.ts`
- **Tests.** `test/appRoutes.test.tsx` ("cold start (the app group)"), `test/signInCycle.test.tsx`

#### TV-ON-02 The server address field

- **Statement.** One field, titled "Connect to OpenAlgo", typed with the TV keyboard. It is pre-filled `http://192.168.`
  on a first run, or with the last server's address after a sign-out. Under it a hint names the address OpenAlgo opens
  at, with an example home-network address on port 5000. Continue (or the keyboard's Done) checks it.
- **Acceptance.** The field has the first focus. A store that cannot be read pre-fills `http://192.168.`. While a check
  runs, Continue reads "Checking…". An error line shows under the field in the loss colour; typing clears it.
- **Source.** `src/app/(onboarding)/server.tsx`, `src/features/onboarding/copy.ts` (`COPY`),
  `src/features/onboarding/useServerSubmit.ts`, `src/ui/tv/TvTextField.tsx`
- **Tests.** `src/features/onboarding/screens.test.tsx` ("server screen"), `src/features/onboarding/serverLook.test.tsx`,
  `src/ui/tv/TvTextField.test.tsx`

#### TV-ON-03 Address rules

- **Statement.** The typed address is trimmed and lower-cased; a path, query or fragment is dropped; a user name or
  password in it is refused; plain http is allowed only for home-network hosts (section 4.4); `localhost` and `127.x`
  are refused in a release build; a scheme other than http or https is refused.
- **Acceptance.** Each refusal is one sentence under the field and nothing is sent: empty ("Enter your OpenAlgo server's
  address."), not an address, credentials ("Leave the user name and password out of the address."), http to a public
  host ("This address needs https. http is allowed only on your home network."), localhost in a release build.
- **Source.** `src/core/config/urlRules.ts` (`normalizeServerUrl`, `classifyHost`), `src/features/onboarding/copy.ts`
  (`URL_ERRORS`)
- **Tests.** `src/core/config/urlRules.test.ts`, `src/features/onboarding/flow.test.ts` ("a bad address says so and
  sends nothing"), `src/features/onboarding/screens.test.tsx`

#### TV-ON-04 Discovery decides where the TV goes

- **Statement.** The TV reads discovery at the address, then app-info, keyless, and routes by what the server says.
- **Acceptance.**
  - Device sign-in on: the code screen (`/device`).
  - Turned off, or off for another reason, or usable discovery that cannot sign this TV in (a newer device sign-in
    version, no Market data scope, sign-in links on another address, no `openalgo-tv` client): the device-off screen.
  - Off because the server is not ready: the not-ready screen.
  - No discovery and the server names itself Desktop (by product or a 1.x version): the Desktop screen.
  - No discovery on an OpenAlgo web older than 2.0.3.7, or naming no version: the update screen. At 2.0.3.7 or later:
    the device-off screen's "did not answer the device sign-in check" (a proxy dropped the path).
  - No discovery and no app-info: "This doesn't look like an OpenAlgo server", under the field.
  - No answer: "Can't reach this server. Check the address and that OpenAlgo is running.", under the field; a ban says
    the server's ban sentence; any other non-answer says "Couldn't check whether this server offers device sign-in. Try
    again."
- **Source.** `src/features/onboarding/flow.ts` (`checkServer`, `routeForDiscovery`), `src/core/auth/discovery.ts`,
  `src/core/config/product.ts`
- **Tests.** `src/features/onboarding/flow.test.ts`, `src/core/auth/discovery.test.ts`,
  `src/features/onboarding/screens.test.tsx`

#### TV-ON-05 Device sign-in turned off

- **Statement.** The device-off screen names the reason in one heading and the fix in one sentence. When an admin can fix
  it, a line names the page to open on a phone or computer: `<server>/admin/device-sign-in` on OpenAlgo web (Admin,
  Device sign-in), `<server>/admin` on Desktop.
- **Acceptance.** Turned off reads "Device sign-in is turned off on this server", says OpenAlgo needs no restart, and
  tells the trader to select Check again. Check again asks again and moves on when device sign-in is on; it stays when
  it is still off. Change server returns to the server step. With no server in the draft it goes to the server step.
- **Source.** `src/app/(onboarding)/device-off.tsx`, `src/features/onboarding/copy.ts` (`deviceOffText`,
  `deviceOffAdmin`)
- **Tests.** `src/features/onboarding/screens.test.tsx` ("device-off screen"), `src/features/onboarding/copy.test.ts`,
  `src/features/onboarding/deviceOffLook.test.tsx`, `src/features/onboarding/noticeFit.test.tsx`

#### TV-ON-06 Server not ready, and a server too old

- **Statement.** Not ready: device sign-in is off because the server's `API_KEY_PEPPER` is shorter than 32 characters;
  the screen says so and how to fix it. Too old: the update screen names the release to update to ("Update OpenAlgo to
  2.0.3.7 or later"), what the server runs, and the native and Docker update steps as text.
- **Acceptance.** Each screen has Check again (first focus) and Change server. Check again moves on once the server
  offers device sign-in.
- **Source.** `src/app/(onboarding)/not-ready.tsx`, `src/app/(onboarding)/update.tsx`, `src/features/onboarding/copy.ts`
  (`UPDATE_COPY`)
- **Tests.** `src/features/onboarding/screens.test.tsx` ("not-ready screen", "update screen"),
  `src/features/onboarding/notReadyLook.test.tsx`, `src/features/onboarding/updateLook.test.tsx`

#### TV-ON-07 OpenAlgo Desktop: not yet

- **Statement.** A server detected as OpenAlgo Desktop (section 4.6) shows "OpenAlgo Desktop does not offer device sign-in
  yet", with its version when known, and that device sign-in is coming in an OpenAlgo Desktop update.
- **Acceptance.** Check again has the first focus and goes on once Desktop offers device sign-in; Change server returns
  to the server step.
- **Source.** `src/app/(onboarding)/desktop-not-yet.tsx`, `src/core/config/product.ts`, `src/features/onboarding/copy.ts`
  (`DESKTOP_COPY`)
- **Tests.** `src/features/onboarding/screens.test.tsx` ("desktop-not-yet screen"), `src/features/onboarding/flow.test.ts`,
  `src/features/onboarding/desktopNotYetLook.test.tsx`

#### TV-ON-08 Every onboarding screen fits the TV

- **Statement.** Each onboarding screen, in its fullest state (the longest error, link and code, a focused button grown),
  fits the 864 x 486 dp content box, with every word whole.
- **Source.** `src/ui/tv/TvFrame.tsx`, the onboarding routes
- **Tests.** `src/features/onboarding/serverLook.test.tsx`, `src/features/onboarding/deviceLook.test.tsx`,
  `src/features/onboarding/noticeFit.test.tsx`

### 5.2 Sign in with a code

**Remote on the code screen.** No hint line. Get a new code and Change server sit bottom right; the focus engine moves
between them with Left and Right. Back is Change server: it stops the poll and returns to the server step.

#### TV-SI-01 The code request

- **Statement.** On the code screen the TV asks the server for a device code as `openalgo-tv`, naming `read:market` and,
  when the server offers it, `read:charts`.
- **Acceptance.** A server that offers all four scopes is asked for `read:market read:charts` only; one without
  `read:charts` is asked for `read:market` alone; the scope field is never empty. A refusal other than "too many
  requests" (`temporarily_unavailable`), and a ban, are final: Get a new code is not offered; "too many" says "Too many
  sign-in requests are waiting. Try again in a few minutes." and offers it, as no reply does.
- **Source.** `src/core/auth/wire.ts`, `src/core/auth/contract.ts` (`TV_SCOPES`, `REQUIRED_SCOPES`),
  `src/features/onboarding/DeviceCodeTv.tsx`
- **Tests.** `src/core/auth/tv.test.ts`, `src/core/auth/wire.test.ts`, `src/core/auth/kit.test.ts`. The code screen's
  sentence for "too many" (`startErrorText`) and which refusals are final have no test of their own (section 10);
  `src/core/auth/wire.test.ts` checks only that the server's 429 is read as a `temporarily_unavailable` refusal.

#### TV-SI-02 The code screen

- **Statement.** "Sign in with a code": "On your phone or computer, open" the server's verification address, "and enter"
  the code, large, grouped `XXXX-XXXX`; a QR code of the complete approval link beside it; "This TV asks to: see market
  data, see your chart setup."; "Code expires in m:ss", counting down from the server's `expires_in`.
- **Acceptance.** The code is grouped whatever the server's formatting. The QR's value is `verification_uri_complete`.
  The QR is 220 dp. A long link wraps whole; the longest code fits on its line beside the QR.
- **Source.** `src/app/(onboarding)/device.tsx`, `src/features/onboarding/DeviceCodeTv.tsx`, `src/ui/QrCode.tsx`,
  `src/ui/qr/encode.ts`
- **Tests.** `src/features/onboarding/device.test.tsx`, `src/features/onboarding/deviceLook.test.tsx`,
  `src/ui/QrCode.test.tsx`, `src/ui/qr/encode.test.ts`

#### TV-SI-03 Waiting for approval

- **Statement.** The TV polls the token endpoint as RFC 8628 says: one poll in flight, never sooner than the interval
  after the last was sent (at least 1 s); `slow_down` adds 5 s and a 429 doubles the interval, both capped at 60 s; no
  reply keeps polling with "Can't reach the server. Still trying…" until the code expires; a ban stops it. Back in the
  foreground a poll that is due goes at once.
- **Acceptance.** The deadline counts from when the code arrived. Abort sends nothing more and drops an answer in flight,
  even an approval. Nothing the loop reports holds the device code.
- **Source.** `src/features/onboarding/devicePoll.ts`, `src/features/onboarding/DeviceCodeTv.tsx`
- **Tests.** `src/features/onboarding/devicePoll.test.ts`, `src/features/onboarding/device.test.tsx`,
  `src/features/onboarding/deviceLook.test.tsx` (the "Still trying" status on screen)

#### TV-SI-04 Expired, denied and Change server

- **Statement.** An expired code says "Code expired" and gives Get a new code the focus; a denied sign-in says "Sign-in
  was denied on the OpenAlgo web." and offers a new code. Change server and Back stop the poll and return to the server
  step. A code endpoint gone since discovery runs the server step again.
- **Source.** `src/features/onboarding/DeviceCodeTv.tsx`, `src/app/(onboarding)/device.tsx`
- **Tests.** `src/features/onboarding/device.test.tsx`

#### TV-SI-05 What an approval keeps

- **Statement.** The TV keeps only `TV_SCOPES` of what the server granted, on the approval and on every refresh. An
  approval without `read:market` is revoked at once and says "This TV needs see market data, and the approval left it
  out." An approval is saved as it comes, with no token check: the kit's `check` (a `ping` alone, never funds) is copied
  from the phone and tested but the code screen does not call it. The TV never calls an account route: once signed in,
  its broker check is a `ping` too.
- **Source.** `src/core/auth/kit.ts`, `src/core/auth/wire.ts`, `src/features/onboarding/DeviceCodeTv.tsx`,
  `src/core/credentials/status.ts`
- **Tests.** `src/core/auth/tv.test.ts` (the scopes kept; the kit's check is a ping alone), `src/core/auth/wire.test.ts`
  ("approved: the token set, scopes kept to TV_SCOPES ..."), `src/core/credentials/status.test.ts` ("check: ping 200 is
  active, ... and funds is never asked"). The revoke of an approval without `read:market` has no test of its own
  (section 10).

#### TV-SI-06 Saving the sign-in

- **Statement.** An approval is saved in order: the profile, then the tokens in the secure store, the profile's sign-in
  record, and a marker last, so a start sees a finished sign-in or none. A save that fails revokes the grant and asks
  for a new code ("Approved, but this TV couldn't save the sign-in. Get a new code to try again."). The save starts as
  the approval arrives, so leaving never revokes a grant the save may still store: should the screen go meanwhile, the
  save's own outcome decides (one that fails is revoked; one that succeeds is kept).
- **Acceptance.** Tokens go to the secure store, never AsyncStorage. While the save runs, Back and Change server do
  nothing and Change server keeps the focus. A sign-in for another origin than the one checked is refused.
- **Source.** `src/features/onboarding/saveSignIn.ts`, `src/core/auth/tokenStore.ts`, `src/app/(onboarding)/device.tsx`
- **Tests.** `src/features/onboarding/device.test.tsx` (the secure store, a failed save revoked, Back and Change server held
  during the save), `src/core/auth/kit.test.ts` (the tokens, the sign-in record, then the marker last),
  `src/core/auth/tokenStore.test.ts`. A screen gone while the save runs has no test of its own (section 10).

#### TV-SI-07 Signed in, the TV opens the chart

- **Statement.** A saved approval replaces the onboarding screens with the app group, whose landing screen is the chart.
  There is no home screen. Every later app start of a signed-in TV opens the chart.
- **Source.** `src/app/(onboarding)/device.tsx`, `src/app/(app)/_layout.tsx`, `src/app/(app)/index.tsx`
- **Tests.** `src/features/onboarding/device.test.tsx` ("approval stores the tokens ... and replaces to /(app)"),
  `test/appRoutes.test.tsx`, `test/signInCycle.test.tsx`

#### TV-SI-08 The session while the app runs

- **Statement.** Every caller gets its access token from one session. One refresh is in flight at a time and its result
  is stored before it is used. A request answered 401 `invalid_token` refreshes once and retries. A sign-in the server
  ended (revoked, `invalid_grant`) deletes the tokens, chart sync's copy, the desk and the watchlists' copy, and sends the
  TV to the server step.
- **Acceptance.** A revoked status stops the feed and calls the signed-out path once. No tokens at a cold start deletes
  the same copies.
- **Source.** `src/core/auth/session.ts`, `src/core/services/services.tsx`, `src/app/(app)/_layout.tsx`
- **Tests.** `src/core/auth/session.test.ts`, `src/core/services/services.test.ts`, `test/appRoutes.test.tsx` ("the
  server ending the sign-in sends the TV to /server")

### 5.3 The chart screen

**Remote on the chart.** The hint line under the chart always says what the keys do where the focus is:

| Where the focus is | Up | Down | Left / Right | OK | Back | Menu | Play/Pause | Hint line |
|---|---|---|---|---|---|---|---|---|
| A pane in the grid (one row of panes) | top bar | bottom row, at Watchlist | next pane | enter the pane | leave the app (or restore a full-screen pane) | top bar | full screen | `OK: open chart · Down: watchlist and tools · Up: top bar` |
| A top-row pane of two rows | top bar | the pane below | next pane | enter | as above | top bar | full screen | `OK: open chart · Down: move · Up: top bar` |
| A bottom-row pane of two rows | the pane above | bottom row | next pane | enter | as above | top bar | full screen | `OK: open chart · Down: watchlist and tools · Up: move` |
| A full-screen pane | top bar | bottom row | | enter | all panes again | top bar | back to the grid | `... · Back: all panes` |
| Inside a pane | zoom in | zoom out | scroll back / forward in time | pane menu | leave to the grid | pane menu | full screen | `OK: menu · Left/Right: scroll · Up/Down: zoom · Back: grid` (`Back: done` in a full-screen pane) |
| The top bar | | the active pane (or the line's Reload or Sync now first) | move along the bar | change, or open (Layout, Settings) | the active pane | | | `OK: change · Left/Right: move · Down: chart` (`OK: open` on Layout and Settings; `Down: reload` or `Down: sync now` while the line shows that button) |
| The bottom row | the pane it came from | stays in the row | move along the row | open (Watchlist, Option chain) or apply (tools) | the pane | top bar | | `OK: open · Left/Right: move · Up: back to the chart` (`OK: apply` on the tools) |
| The loading cover | top bar | | | | leave the app | top bar | | `The chart is loading · Up: top bar` |
| A pane notice's Reload | top bar | the active pane | | reload the pane | the pane | | | `OK: reload · Up: top bar · Down: chart` |
| Sync now on the line under the top bar | top bar | the active pane | | sync now | the pane | | | `OK: sync now · Up: top bar · Down: chart` |
| Reload over a chart that cannot be shown | top bar | | | reload the page | leave the app | | | `OK: reload · Up: top bar` |
| The pane menu or the Layout menu | the row above | the row below | change a setting's value | pick | one level back, then close | | | `OK: pick · Back: close` (`Back: go back` in a panel; per setting in Indicator settings) |

#### TV-CH-01 The chart is the landing screen

- **Statement.** A signed-in TV opens to the chart on every app start. Back on the chart, in the grid with nothing full
  screen, is not handled: Android leaves the app. Back never signs out. A signed-out session never shows a blank chart:
  the route sends the TV to the server step.
- **Source.** `src/app/(app)/index.tsx`, `src/features/chart/ChartScreen.tsx`, `src/features/chart/remote.ts`
- **Tests.** `test/appRoutes.test.tsx` ("the chart (the landing screen)"), `src/features/chart/screen.test.tsx` ("Back
  leaves the pane ... Back in the grid is the app leaving"), `src/features/chart/remote.test.ts`

#### TV-CH-02 The grid of panes

- **Statement.** The chart is one WebView running openalgo-charts' chart grid with up to four panes (`TV_MAX_PANES`), in
  the web layout's arrangement as the web has it (its slots, sizes and spans, when it has four panes or fewer;
  TV-LY-06 otherwise) or a layout picked on the TV (TV-LY-01). A transparent focusable overlay lies on each cell the page
  reports, scaled from the page's size to the screen's; the WebView itself never takes the focus (a native patch blocks
  it for the view and its children). Before the page reports its cells, one cover overlay holds the first focus; while
  the page loads it reads "Loading the chart…". The active pane's overlay takes the focus once the page names its active
  pane.
- **Acceptance.** Four cells give four overlays at the scaled rectangles, the active pane's preferred. Focusing an overlay
  makes that pane active on the page. A focused overlay shows the 3 dp accent ring and does not grow. A late `active`
  from the page never pulls the focus out of the top bar or the tools. A focus moved off the cover while the chart loads
  stays where it went.
- **Source.** `src/features/chart/ChartScreen.tsx`, `src/features/chart/PaneOverlay.tsx`, `src/features/chart/overlay.ts`,
  `src/dom/chart/GridDom.tsx`, `src/dom/chart/grid.ts`
- **Tests.** `src/features/chart/screen.test.tsx` ("the grid of four (task 7)", "the page's own order"),
  `src/features/chart/PaneOverlay.test.tsx`, `src/features/chart/overlay.test.ts`, `src/dom/chart/grid.test.ts`,
  `scripts/patch-dom-webview.test.mjs` ("Android TV: the WebView never takes D-pad focus, ...")

#### TV-CH-03 Inside a pane: scroll and zoom

- **Statement.** OK on a pane enters it: the focus stays on that pane's own overlay, which names itself as the next focus
  in all four directions. Left and Right scroll the time axis by 20% of the visible span (at least one bar). Up zooms in
  and Down zooms out by a factor of 1.25 about the right edge, between 20 and 10,000 bars. Near the oldest bar (within 10
  bars) the pane asks for one older page of history, one request at a time. OK or Menu opens the pane menu; Back leaves
  the pane to the grid, with the focus still on it. An entered pane shows a 6 dp accent ring.
- **Acceptance.** A key down is one step; a key up is nothing; five repeated Left key-downs are five pans. A pan of a
  pane joined by the web's viewport link moves the linked panes too. An older page that fails is said once as that
  pane's error; the pane keeps its candles.
- **Source.** `src/features/chart/remote.ts`, `src/features/chart/useRemote.ts`, `src/dom/chart/navigate.ts`,
  `plugins/withKeyDownEvents.js`
- **Tests.** `src/features/chart/remote.test.ts`, `src/dom/chart/navigate.test.ts` (the steps and the 20 and 10,000 bar
  bounds), `src/features/chart/screen.test.tsx` ("inside a pane, and the chart tools"), `src/dom/chart/grid.test.ts`
  ("pan left moves p0's window 20%", "zoom in narrows p0", "three quick pans past the oldest bar ask one older page"),
  `src/features/chart/PaneOverlay.test.tsx`

#### TV-CH-04 Full screen

- **Statement.** Play/Pause makes the focused pane full screen and back. The pane menu offers Full screen, or Exit full
  screen, except in a grid of one. Back in the grid restores a full-screen pane; inside a full-screen pane Back leaves the
  pane and it stays full screen, and the hints say so ("Back: done", then "Back: all panes").
- **Acceptance.** A full-screen pane's hidden panes give up their live subscriptions and stop their polls; restoring them
  refreshes each once.
- **Source.** `src/features/chart/remote.ts`, `src/features/chart/copy.ts` (`gridHint`, `paneHint`),
  `src/features/chart/PaneMenu.tsx`
- **Tests.** `src/features/chart/remote.test.ts`, `src/features/chart/screen.test.tsx` ("Play/Pause maximizes", "a
  full-screen pane's hints"), `src/features/chart/paneMenu.test.tsx`, `src/dom/chart/grid.test.ts` ("maximize p1
  releases ...")

#### TV-CH-05 The top bar

- **Statement.** A 44 dp row above the chart: the active pane's symbol, interval and chart type, then Indicators, Layout
  and Settings. Each value button shows what the active pane shows now and follows the active pane as it changes. The
  symbol opens the symbol search for that pane (TV-SR-01); the interval, chart type and Indicators open the pane menu at
  that panel; Layout opens the Layout menu (TV-LY-01); Settings opens Settings (TV-ST-01). Back from any of them with no
  change gives the focus back to the button.
- **Acceptance.**
  - An option or a future reads underlying, strike and side (or FUT), then a compact expiry (`NIFTY 26000 CE 2 Dec`,
    with the year only beyond the next twelve months); any other symbol is cut with an ellipsis at 16 characters.
  - In a full row the symbol gives up width first, its words ending in an ellipsis; the interval, chart type,
    Indicators, Layout and Settings never shrink (measured with the longest options the app can show beside every chart
    type).
  - While the chart loads or cannot be shown, the value buttons are dimmed and skipped by the focus; Layout and Settings
    work all the time.
  - Down or Back from any top bar button goes to the active pane, never the pane under the button (0.1.1).
- **Source.** `src/features/chart/TopBar.tsx`, `src/features/chart/copy.ts` (`symbolLabel`, `topBarHint`),
  `src/market/instruments/derivative.ts`, `src/features/chart/ChartScreen.tsx`
- **Tests.** `src/features/chart/screen.test.tsx` ("the top bar", "the top bar and the pane menu (task 9a)", "Down from any
  top bar button goes to the active pane"), `src/features/chart/TopBar.test.tsx`, `src/features/chart/copy.test.ts`

#### TV-CH-06 The line under the top bar

- **Statement.** One line over the chart's top edge, under the top bar, shows only when it applies: the active pane's
  notice (TV-CH-09), or chart sync's sentence (TV-SY-05). The pane notice wins. The line lies over the chart, so the chart
  never changes size as it comes and goes, and it shows only over a chart that is ready. While it shows a button (Reload
  or Sync now), Down from the top bar stops on that button first, and Down from it goes to the active pane; a line with no
  button is passed by.
- **Source.** `src/features/chart/SyncNote.tsx`, `src/features/chart/PaneNotice.tsx`, `src/features/chart/ChartScreen.tsx`
- **Tests.** `src/features/chart/screen.test.tsx` ("with the active pane's notice showing, Down from the top bar stops on
  its Reload", "with chart sync's Sync now showing, Down from the top bar stops on it", "the line sits over the chart's top
  edge"), `src/features/chart/SyncNote.test.tsx`

#### TV-CH-07 The bottom row

- **Statement.** One row under the chart: Watchlist, Option chain, Zoom in, Zoom out, Reset view and Grid lines. Down from
  a bottom-row pane enters the row at Watchlist; Left and Right move along it; Up or Back returns to the pane the focus
  came from. Zoom in, Zoom out and Reset view act on the active pane; Reset view is the pane's first view, the web's (the
  latest 120 bars with a 4-bar pad, the price scale on auto). Watchlist and Option chain open their screens over the chart
  (TV-WL-01, TV-OC-01), once on a quick double press.
- **Acceptance.** Until the chart is ready the tools are dimmed and do nothing, and the hint offers Left/Right only while
  another button can take the focus; Watchlist and Option chain work all the time. The fullest row fits 864 dp. The tools
  look pressable at rest (a pill with a soft fill and edge).
- **Source.** `src/features/chart/ChartToolbar.tsx`, `src/features/chart/copy.ts` (`TOOL_COPY`, `toolHint`),
  `src/dom/chart/viewport.ts`, `src/features/chart/away.ts`
- **Tests.** `src/features/chart/screen.test.tsx` ("the chart tools sit under the chart", "the tools' D-pad path", "Left/Right
  move through Watchlist, Option chain, ...", "measured in Roboto, the fullest bottom row fits in 864 dp"),
  `src/features/chart/ChartToolbar.test.tsx`, `src/dom/chart/grid.test.ts` ("fit returns p0 to its default view")

#### TV-CH-08 Grid lines

- **Statement.** Grid lines switches every pane's grid lines at once. The label says what the chart shows: "Grid lines:
  On" or "Grid lines: Off", or plain "Grid lines" while no TV choice is made and the chart has not loaded. The choice is
  kept on the TV for the signed-in profile and every later page is built with it before its first paint. With no choice
  each web pane keeps the web's lines, the label says the web's setting (On when any pane shows lines), and every pane the
  TV makes draws that setting too.
- **Source.** `src/features/chart/gridLines.ts`, `src/features/chart/ChartToolbar.tsx`, `src/dom/chart/grid.ts`
- **Tests.** `src/features/chart/screen.test.tsx` ("Grid lines: the label says what the chart shows", "with no TV choice,
  Grid lines says no state while the chart loads"), `src/dom/chart/grid.test.ts` ("Grid lines off hides the lines of every
  pane", "without a TV choice ...")

#### TV-CH-09 A pane in trouble

- **Statement.** The widget's own toasts and status rows are hidden (their buttons are out of the remote's reach). The
  active pane's problem is one line under the top bar with Reload: "Could not load <symbol> <interval>[: reason]", "<symbol>
  <interval> may be out of date[: reason]" (a refresh failed in session), or "No candles for <symbol> <interval> yet".
  Reload redraws that pane; the line goes when the pane is ready again. When OpenAlgo is reachable again, the panes in
  trouble reload once by themselves.
- **Acceptance.** Reload takes the focus only when the chart is in front, no menu is open and the focus is on a pane or
  nowhere, never because the remote moved onto a pane already in trouble. A refresh that fails after the close, once a
  refresh after the close answered, is no problem: the pane keeps polling and repairs itself.
- **Source.** `src/features/chart/PaneNotice.tsx`, `src/features/chart/copy.ts` (`paneProblem`), `src/dom/chart/grid.ts`
- **Tests.** `src/features/chart/screen.test.tsx` ("a pane in trouble (task 7b)"), `src/dom/chart/grid.test.ts` ("in the
  session, history failing is one stale event", "after the close, history failing is nothing new")

#### TV-CH-10 A chart that cannot be shown

- **Statement.** A page not ready in 45 s shows "The chart didn't load." (or the load error's message) with Reload, which
  has the focus. A renderer the OS killed is built again at once with the TV's changes, at most once a minute; a second
  loss within 60 s shows "The chart was closed to free memory." with Reload.
- **Source.** `src/features/chart/useGridPage.ts` (`GRID_READY_TIMEOUT_MS`, `GONE_RELOAD_MS`), `src/features/chart/copy.ts`
- **Tests.** `src/features/chart/screen.test.tsx` ("a page that does not load", "a lost renderer reloads with source tv and
  the last snapshot")

#### TV-CH-11 A change the page refuses

- **Statement.** A change the page cannot make (an interval it lacks, a study it refuses, a setting out of range, a symbol
  it cannot load) shows one line over the chart's bottom edge for 4 s, "Could not change the interval" (the symbol, the
  chart type, the indicators, the <study> settings). It never takes the focus; nothing fails silently.
- **Source.** `src/features/chart/changes.ts`, `src/features/chart/ChartScreen.tsx` (`REFUSED_MS`),
  `src/features/chart/copy.ts` (`refusedLine`)
- **Tests.** `src/features/chart/screen.test.tsx` ("a change the page refuses shows 'Could not change the interval' over
  the chart for 4 s"), `src/features/chart/paneMenu.test.tsx`

#### TV-CH-12 Back to the chart lands where it left

- **Statement.** Back from a screen over the chart (watchlist, option chain, search, Settings) gives the focus back to the
  place it was opened from (its button, or the pane whose menu opened the search); a pick gives it to the pane the pick
  went into. The place is asked for the focus at once and every 100 ms until it reports it, for up to 1.5 s; with none by
  then and no view of the chart focused, the active pane's overlay is asked. Until a view of the chart reports the focus,
  the hint line names no place.
- **Acceptance.** A remote key after the place had the focus, or Back, ends the ask. A focus Android gave elsewhere and
  kept at the bound is left where it is.
- **Source.** `src/ui/tv/focusAsk.ts`, `src/ui/tv/requestTVFocus.ts`, `src/features/chart/ChartScreen.tsx`
- **Tests.** `src/ui/tv/focusAsk.test.ts`, `src/features/chart/screen.test.tsx` ("back to the chart: the asked place takes
  the focus")

#### TV-CH-13 Screens over the chart open once

- **Statement.** Every screen the chart opens (search, watchlist, option chain, Settings) goes through one guard: a second
  open within 1,000 ms, before the first came to the front, is nothing.
- **Source.** `src/features/chart/ChartScreen.tsx` (`SEARCH_OPEN_GUARD_MS`, `openAway`)
- **Tests.** `src/features/chart/screen.test.tsx` ("a quick double press on the symbol opens one search", "Watchlist opens
  /watchlist once on a quick double press", "Settings opens once on a quick double press")

#### TV-CH-14 A hidden chart does nothing

- **Statement.** While another screen is over the chart, or the app is in the background, every pane is switched off
  (no live subscription, no history polls) and native holds back the page's requests. Back in front, each pane refreshes
  once.
- **Source.** `src/features/chart/useGridPage.ts`, `src/features/chart/useGridGateway.ts`, `src/dom/chart/grid.ts`
- **Tests.** `src/features/chart/screen.test.tsx` ("Settings over the chart turns the page off", "with /watchlist in front,
  every pane is switched off", "with /optionchain in front, ..."), `src/features/chart/gateway.test.ts`,
  `src/dom/chart/grid.test.ts` ("grid.visible false releases every live subscription")

#### TV-CH-15 The screen stays awake over live prices

- **Statement.** While the chart is in front and the app is active, and a chart is loading or shown, the screen stays
  awake (`expo-keep-awake`, tag `openalgo-tv-chart`), so the TV's screensaver never covers live prices. Settings or the
  search over the chart, the app in the background, sign-in, and a chart that cannot be shown let the screensaver run.
  The watchlist and the option chain keep their own tags (TV-WL-08, TV-OC-09). There is no setting.
- **Acceptance.** A keep-awake the platform refuses is only logged; the chart goes on. Releasing one screen's tag never
  releases another's.
- **Source.** `src/features/chart/useChartKeepAwake.ts`, `src/ui/tv/useKeepAwake.ts`
- **Tests.** `src/features/chart/keepAwake.test.tsx`, `src/ui/tv/useKeepAwake.test.tsx`, `src/features/chart/screen.test.tsx`
  ("the chart keeps the screen awake while it is in front", "a page that cannot be shown lets the screensaver run")

#### TV-CH-16 Each pane reads at its cell's size

- **Statement.** In every cell the price pane keeps at least half the chart's height, and each study pane at least its
  least plot (64 CSS px, more for a study with levels on a declared range, such as RSI's 110 px); when the cell cannot give
  that, the study panes farthest from the price pane fold to a one-line strip, and when even those would take the price
  pane under half, the cell shows the price pane alone. The info line under each chart never cuts a number or a word: it
  leaves out whole items from its least useful end, and the symbol, the interval and the close are never left out.
- **Acceptance.** The fit is the page's own act; a snapshot the TV keeps carries the web's weights and folds, never the
  TV's.
- **Source.** `src/dom/chart/paneFit.ts`, `src/dom/chart/statusFit.ts`
- **Tests.** `src/dom/chart/paneFit.test.ts`, `src/dom/chart/statusFit.test.ts`, `src/dom/chart/grid.test.ts` ("the owner's
  GOLD RSI 14 in a 2 x 2 cell", "each pane's info line at 2 x 2 gives way")

#### TV-CH-17 The countdown follows the session

- **Statement.** A bar-close countdown the web turned on shows only while the pane's market is in session; the page turns
  it off while the market is closed and on again in session. A snapshot the TV keeps carries the web's countdown on.
- **Source.** `src/dom/chart/countdown.ts`, `src/dom/chart/sessions.ts`
- **Tests.** `src/dom/chart/countdown.test.ts`, `src/dom/chart/grid.test.ts` ("the web's bar countdown shows only while the
  pane's market is in session")

### 5.4 Intervals

#### TV-IV-01 The interval panel

- **Statement.** The pane menu's Interval (also the top bar's interval button) lists the web's interval favourites first,
  then the server's other intervals, in plain words ("15 minutes", "1 hour", "1 day"); the current one is marked
  "Current" and focused. A pick posts the interval for that pane and closes the menu.
- **Acceptance.** Picking what the pane shows changes nothing. The pick is the TV's change once the page shows it.
- **Source.** `src/features/chart/PaneMenu.tsx`, `src/features/chart/copy.ts` (`intervalName`), `src/dom/chart/intervals.ts`,
  `src/market/chart/intervals.ts`
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("Interval lists 1m, 5m, 15m, 1h, D first", "intervals in plain words"),
  `src/dom/chart/chart.test.ts` ("intervals"), `src/market/chart/intervals.test.ts`

#### TV-IV-02 The interval in the top bar

- **Statement.** The top bar shows the interval as the short code the web shows (`5m`, `1h`, `D`); the menu names it in
  words.
- **Source.** `src/features/chart/TopBar.tsx`
- **Tests.** `src/features/chart/screen.test.tsx` ("ready puts the active pane's NIFTY, 5m and Candles in the top bar")

#### TV-IV-03 Default interval

- **Statement.** A pane opens on its saved interval while the server still offers it, else 5m, else the first minute
  interval the server offers, else the server's first interval, else D.
  Without chart sync the page opens one pane on `NSE_INDEX:NIFTY` at 5m.
- **Source.** `src/dom/chart/intervals.ts`, `src/dom/chart/grid.ts`
- **Tests.** `src/dom/chart/chart.test.ts` ("the default interval is the saved one, else 5m, ..."),
  `src/dom/chart/grid.test.ts` ("source none opens one pane on NSE_INDEX:NIFTY at 5m")

#### TV-IV-04 How much history a pane loads

- **Statement.** A pane's first load reaches back as OpenAlgo web does (`lookbackDays`: 7 days for 1m, 30 for 5m, 60 for
  15m, 180 for an hour, 3 years for a day), but never further than 10,000 bars of its interval would reach. Older history
  comes a page at a time as the trader scrolls back. Each pane holds at most 10,000 bars; the panes share one bar cache of
  at most 8 series and 40,000 bars. A symbol or interval change widens the first load again.
- **Source.** `src/dom/chart/lookback.ts`, `src/dom/chart/paneFeeds.ts`, `src/dom/chart/feeds.ts` (`BAR_CACHE_SIZE`),
  `src/dom/chart/gridOptions.ts` (`PANE_MAX_BARS`)
- **Tests.** `src/dom/chart/lookback.test.ts`, `src/dom/chart/paneFeeds.test.ts` ("reaches back no further than a pane
  keeps"), `src/dom/chart/chart.test.ts` ("the shared cache"), `src/dom/chart/grid.test.ts`
  ("the first load of a 15m pane asks the web's 60 days", "a symbol change in the pane widens its first load again")

### 5.5 Chart types

#### TV-CT-01 Every chart type the library offers

- **Statement.** The pane menu's Chart type (also the top bar's chart type button) lists every chart type the page's
  catalog offers, by name, with the series transforms (Heikin Ashi, Renko, range bars, line break, point and figure,
  Kagi); openalgo-charts 2.7.5's `chartTypeChoices()` returns 17 (11 series types and 6 transforms), as the 0.1.0 notes
  count; no test asserts the count. A pick posts the chart type for that pane.
- **Acceptance.** A chart type the widget does not offer is refused and said once with its pane (TV-CH-11).
- **Source.** `src/dom/chart/catalog.ts`, `src/dom/chart/tiers.ts`, `src/features/chart/PaneMenu.tsx`
- **Tests.** `src/dom/chart/chart.test.ts` ("every chart type and transform is offered"), `src/dom/chart/grid.test.ts`
  ("a grid.init ... a catalog with every chart type", "a chart type the widget does not offer ... is refused"),
  `src/features/chart/paneMenu.test.tsx` ("Chart type lists every chart type the page offers")

#### TV-CT-02 Candle and direction colours

- **Statement.** On every chart, in both themes, candles, their wicks and the last-price tag rise in the profit green and
  fall in the loss red (0.2.1). Buy is blue and sell orange wherever a direction is shown. A pane saved on the web with
  the other theme still draws the TV theme's colours, and a theme change restyles every cell.
- **Source.** `src/dom/chart/theme.ts`, `src/ui/v3-tokens.ts`
- **Tests.** `src/dom/chart/chart.test.ts` ("candles rise in profit green and fall in loss red; BUY is blue and SELL
  orange"), `src/dom/chart/grid.test.ts` ("a pane saved with widget.theme light still draws the TV's dark-scheme candles",
  "a new scheme restyles every cell"), `src/ui/v3-tokens.test.ts`

### 5.6 Indicators

**Remote in the pane menu.** Up and Down move along a list; OK picks; Back goes one level back, then closes the menu with
the focus back inside the pane; Page Up and Page Down move seven rows; in Indicator settings Left and Right change a
number or a choice. The hint says what OK and Back do for each row kind.

#### TV-IN-01 Add indicator

- **Statement.** Indicators, Add indicator lists groups, then the studies in a group: all 113 openalgo-charts built-ins
  and the trader's OpenScript studies the page has. Custom JavaScript indicators are never offered. A pick posts the study
  for the pane and closes the menu; it is the TV's change once the page shows it.
- **Source.** `src/features/chart/PaneMenu.tsx`, `src/dom/chart/catalog.ts`, `src/dom/chart/tiers.ts`
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("Indicators -> Add indicator -> Momentum -> RSI posts addStudy"),
  `src/dom/chart/chart.test.ts` ("all 113 built-in indicators register, each with defaults")

#### TV-IN-02 Type to find

- **Statement.** At the top of Add indicator, a framed "Type to find" box takes the first focus with no keyboard. OK in
  it opens the TV keyboard. Typed words find studies by name in every group, whatever the case, in the groups' place;
  Down goes into them and OK adds one; words that find nothing say "No indicators match <words>"; clearing the field
  brings the groups back. The keyboard's Done closes it and gives the focus back to the box.
- **Acceptance.** Hints: "OK: type · Down: groups" with nothing typed, "OK: type · Down: results" with studies found,
  "OK: type · Back: go back" with none, and "Back: hide the keyboard then go back" while the keyboard is up (true after
  Back too on a TV whose keyboard tells the app nothing). Back on Add indicator from a group gives that group the focus.
- **Source.** `src/features/chart/PaneMenu.tsx`, `src/ui/tv/TvTextField.tsx`, `src/features/chart/copy.ts` (`HINT_COPY`)
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("Add indicator has a Type to find field at the top", "typing finds
  studies by name across every group", "words that find nothing say so", "Done on the TV keyboard closes it"),
  `src/ui/tv/TvTextField.test.tsx`

#### TV-IN-03 Remove indicator

- **Statement.** Remove indicator lists the pane's studies; a pick removes it. A pane with no studies offers Add indicator
  only.
- **Source.** `src/features/chart/PaneMenu.tsx`
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("Remove indicator lists p1's studies", "a pane with no studies offers
  Add indicator only")

#### TV-IN-04 Indicator settings

- **Statement.** Indicator settings lists the pane's studies, then a study's settings as rows built from its input
  descriptor: a number stepped with Left and Right by its step within its bounds (an arrow dimmed at a bound), a switch
  turned with OK, a choice cycled with Left and Right, a colour picked from Blue, Red, Green, Orange, Purple, Teal, Grey,
  Black and White ("Custom" for any other). Apply posts the settings; OK on a number or a choice applies only once
  something changed. Once something changed, each setting's hint ends "Back: cancel changes" and the Back
  button's reads "OK: cancel changes".
- **Acceptance.** Apply with nothing changed posts nothing; Back drops the changes. A setting its study turns off for now
  is dimmed (its words, never its ring) and inert, and its hint says "Off with these settings"; a switch turned in the
  menu enables what it governs at once. Apply and Back are one focus guide entered at Apply. A held key steps once per
  key down. A descriptor the TV cannot read in part leaves that setting out and never stops the pane. The page checks
  every key and value against the study's descriptor before applying it.
- **Source.** `src/features/chart/PaneMenu.tsx`, `src/features/chart/conditions.ts`, `src/features/chart/copy.ts`
  (`NAMED_COLOURS`), `src/dom/chart/commands.ts`
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("Indicator settings on HalfTrend", "a switch turns with OK, a choice
  cycles ...", "a setting whose condition is false shows as disabled"), `src/dom/chart/grid.test.ts` ("studySettings on
  HalfTrend", "a setting with activeWhen says it is off")

#### TV-IN-05 Long lists

- **Statement.** In any of the pane menu's lists, Page Up and Page Down (the channel keys, where the remote has them) move
  the focus seven rows. Rows are inset so the focus grow is never cut.
- **Source.** `src/features/chart/PaneMenu.tsx` (`PAGE_ROWS`, `ROW_INSET`)
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("Page Down and Page Up (the channel keys) jump a page of rows", "a
  row's focus grow fits inside the panel")

#### TV-IN-06 The web's studies on the TV

- **Statement.** Each pane's web studies are applied with their settings. OpenScript studies are compiled on the TV;
  custom JavaScript studies, unknown studies and studies the widget refuses are left out of that pane only,
  each with its reason, which Settings lists (TV-ST-04); the web's comparisons are not drawn and are not listed.
- **Source.** `src/dom/chart/setup.ts`, `src/dom/chart/openscript.ts`, `src/features/chart/copy.ts` (`droppedLine`)
- **Tests.** `src/dom/chart/setup.test.ts`, `src/dom/chart/openscript.test.ts`, `src/dom/chart/grid.test.ts` ("an unknown
  study, `ema` in custom_ids and a comparison are left out of their pane only")

#### TV-IN-07 Indicators recalculate on repaired candles

- **Statement.** When history corrects a closed bar or reconciles the forming one, the studies on the pane are calculated
  again from the repaired bars.
- **Source.** `src/dom/chart/liveCandles.ts`, `src/dom/chart/grid.ts`
- **Tests.** `src/dom/chart/grid.test.ts` ("a study recomputes after a repair")

### 5.7 Layouts

**Remote in the Layout menu.** Up and Down move; OK picks; Back closes. Hint: `OK: pick · Back: close`.

#### TV-LY-01 The Layout menu

- **Statement.** The top bar's Layout opens a side panel with six choices: Web layout, 1 x 1, 2 side by side, 2 stacked,
  1 + 2 and 2 x 2, the one on screen marked "Current" and focused. Never more cells than the cap of four.
- **Acceptance.** A pick before the chart is ready only closes the menu. Picking the layout on screen closes the menu and
  changes nothing.
- **Source.** `src/features/chart/LayoutMenu.tsx`, `src/features/chart/layouts.ts` (`TV_LAYOUTS`, `LAYOUT_COPY`)
- **Tests.** `src/features/chart/layoutMenu.test.tsx`, `src/features/chart/layouts.test.ts`, `src/features/chart/screen.test.tsx`
  ("Layout sits in the top bar before Settings and opens the layout menu")

#### TV-LY-02 A layout changes only the arrangement

- **Statement.** A picked layout keeps the panes the TV has (their symbol, interval, chart type and studies); the active
  pane stays in a smaller layout; the panes a smaller layout hides are kept off screen and a larger layout brings them
  back first, as they were. So 2 x 2, 1 x 1, 2 x 2 shows the same four panes, after an app open too. Only Sync now
  replaces the TV's chart choices.
- **Source.** `src/features/chart/LayoutMenu.tsx`, `src/dom/chart/grid.ts`, `src/features/chart/tvDesk.ts`
- **Tests.** `src/dom/chart/grid.test.ts` ("2 x 2 -> 1 x 1 -> 2 x 2 shows the same four panes", "a layout with fewer cells
  keeps the active pane"), `src/features/chart/layoutMenu.test.tsx`, `src/features/chart/screen.test.tsx` ("a layout pick
  keeps the TV's chart choices; only Sync now replaces them")

#### TV-LY-03 How new cells are filled

- **Statement.** Cells beyond the panes the TV has are filled in order with the web layout's remaining panes, then
  `NSE_INDEX:NIFTY`, `NSE_INDEX:BANKNIFTY`, the MCX CRUDEOIL front-month future (the nearest expiry on or after today,
  found with a symbol search as the layout is picked) and `BSE_INDEX:SENSEX` (in the front month's place when the search
  finds none). Each is on the web's first pane's interval with no studies, never repeats what a kept pane shows, and links
  with no other pane.
- **Source.** `src/features/chart/layouts.ts` (`fillDefaults`, `fillOrder`, `frontMonth`), `src/features/chart/LayoutMenu.tsx`
- **Tests.** `src/features/chart/layouts.test.ts`, `src/features/chart/layoutMenu.test.tsx` ("a search that fails fills SENSEX
  in the front month's place"), `src/dom/chart/grid.test.ts` ("fill sets p1 to BANKNIFTY at the first pane's interval")

#### TV-LY-04 Web layout

- **Statement.** Web layout puts the web's arrangement back (its slots, sizes and spans, within the cap) with the TV's
  panes in it: its slots take the TV's panes in reading order, then the ones kept off screen; a slot left over takes a web
  pane the TV does not show; the TV's panes it has no room for are kept off screen. It keeps the desk. Before it
  rearranges, the TV asks the page for its grid as it is now (waited for up to 1 s).
- **Source.** `src/features/chart/layouts.ts` (`webArrangement`), `src/features/chart/LayoutMenu.tsx`,
  `src/features/chart/useGridPage.ts` (`SNAPSHOT_FLUSH_MS`)
- **Tests.** `src/features/chart/layouts.test.ts` ("webArrangement: Web layout keeps the TV's chart choices"),
  `src/features/chart/screen.test.tsx` ("with a TV desk whose p0 differs from the web, picking Web layout keeps p0", "a page
  that never answers the snapshot ask"), `src/features/chart/layoutMenu.test.tsx` ("Web layout restores the projection")

#### TV-LY-05 A picked layout is kept

- **Statement.** A picked layout is a TV change once the page has laid it out (within 5 s), kept across app opens until
  Sync now. A page that does not lay it out in time changes nothing more.
- **Source.** `src/features/chart/LayoutMenu.tsx` (`LAYOUT_WAIT_MS`), `src/features/chart/tvDesk.ts`
- **Tests.** `src/features/chart/layoutMenu.test.tsx` ("the TV change waits for the page to lay the layout out", "no layout
  from the page within LAYOUT_WAIT_MS"), `src/features/chart/screen.test.tsx` ("after an app open the TV's layout stays")

#### TV-LY-06 A web layout larger than four

- **Statement.** A web layout of six or eight charts shows its first four in reading order on an even grid (one row for up
  to three panes, two rows for four), the web's active pane if it was kept, else the first; link groups with no kept pane
  are removed. While the web layout is on screen, the line under the top bar says "Showing 4 of the 8 charts in your
  OpenAlgo web layout", and so does Settings.
- **Source.** `src/core/chartsync/projectGrid.ts`, `src/features/chart/copy.ts` (`CHART_COPY.capped`)
- **Tests.** `src/core/chartsync/projectGrid.test.ts`, `test/contract/projectGrid.contract.test.ts`,
  `src/features/chart/screen.test.tsx` ("with grid8 the top bar says 'Showing 4 of the 8 charts ...'", "a web layout that
  fits says nothing of the cap")

### 5.8 Chart sync from OpenAlgo web

#### TV-SY-01 One way, on every app open

- **Statement.** The TV reads the web's chart setup (`GET /chart-sync/api/state`, with the device token and an ETag) on a
  cold start, on every return to the foreground, and when the trader chooses Sync now; it applies what it read on a cold
  start, on a return after 120 s or more away (an app open) and on Sync now. A quicker return only reads: a newer setup
  found then waits, and the line under the top bar offers Sync now (TV-SY-05). It writes nothing back. There is no timed
  sync. One sync runs at a time; an open during a sync joins it.
- **Acceptance.** A return after 119 s reads (a 304) and applies nothing new; after 120 s it applies. A 304 keeps the
  copy. No request carries an API key; the token travels only as `Authorization`; every read is a `GET`. An open waits at
  most 3 s for the read before the chart opens on the copy it has; 15 s of silence abandons the read.
- **Source.** `src/core/chartsync/controller.ts`, `src/core/chartsync/contract.ts` (`OPEN_WAIT_MS`, `FETCH_IDLE_MS`,
  `LONG_BACKGROUND_MS`), `src/core/http/conditional.ts`
- **Tests.** `src/core/chartsync/controller.test.ts` ("when it syncs", "the answers"), `src/core/services/services.test.ts`
  ("chart sync in the services"), `src/core/http/conditional.test.ts` ("GET with Bearer, If-None-Match, ..."). That no
  sync runs on a timer has no test of its own (section 10).

#### TV-SY-02 What comes from the web

- **Statement.** The web layout's panes in their grid with each pane's symbol, interval, chart type, studies and their
  settings, the chart settings, the interval favourites, the active pane and link groups, and each pane's drawings
  (shown, read-only: no drawing tools). Not applied: the web's theme, comparisons and alerts; custom JavaScript studies.
- **Source.** `src/core/chartsync/projectGrid.ts`, `src/dom/chart/setup.ts`, `src/dom/chart/grid.ts`
- **Tests.** `src/core/chartsync/projectGrid.test.ts` ("the shared example on a grid of four"), `src/dom/chart/grid.test.ts`
  ("p0 shows its NIFTY trendline", "the web's pane settings apply"), `src/core/chartsync/controller.test.ts` ("what the grid
  is told")

#### TV-SY-03 The TV keeps its own changes (the desk)

- **Statement.** What the trader changes on the TV (a symbol, an interval, a chart type, a study and its settings, a
  layout and the panes it filled) is kept on the TV for the signed-in profile as the desk: the grid as the page last sent
  it (2 s after each change, at most 1,000,000 characters; a larger one keeps the last desk), the layout picked, and the
  web setup it was made over. Every app open builds the chart from the desk when there is one. Reset view and Full
  screen are not changes.
- **Acceptance.** A desk made under another sign-in is deleted when read. The end of a sign-in (Settings' sign-out, a
  sign-in the server ended, a cold start with no tokens) deletes the desk, after any save already asked for, and nothing
  keeps it again. The desk holds chart setup only: no token, no server address.
- **Source.** `src/features/chart/tvDesk.ts`, `src/features/chart/useGridPage.ts`, `src/dom/chart/grid.ts` (`SNAPSHOT_MS`)
- **Tests.** `src/features/chart/tvDesk.test.ts`, `src/features/chart/screen.test.tsx` ("app opens, Sync now and a lost
  renderer: the TV keeps its changes"), `src/dom/chart/grid.test.ts` ("after a change a snapshot follows in 2 s"),
  `src/features/chart/paneMenu.test.tsx` ("a study change calls markTvChange; Reset view and Full screen do not")

#### TV-SY-04 Sync now

- **Statement.** Sync now (on the line under the top bar, in the pane menu and in Settings) lets the desk and the layout
  picked go, loads the web's setup and builds the chart over it. It is the only thing that replaces the TV's chart
  choices. It never trades the TV's chart for the fallback one: where there is nothing to build from (OpenAlgo not
  reached with no copy, nothing saved on the web, an app too old for the web's setup, chart sync gone), the desk and the
  chart stay. It waits at most 63 s.
- **Source.** `src/features/chart/tvDesk.ts` (`syncNowFromWeb`, `SYNC_NOW_WAIT_MS`), `src/core/chartsync/controller.ts`
- **Tests.** `src/features/chart/tvDesk.test.ts` ("Sync now (syncNowFromWeb ...)"), `src/features/chart/screen.test.tsx`
  ("a newer web revision says so over the chart with Sync now", "Sync now that brings nothing new ... leaves an unchanged
  chart"), `src/core/chartsync/controller.test.ts` ("Sync now")

#### TV-SY-05 What the line under the top bar says

- **Statement.** Only when it applies:
  - the web's setup is newer than the one the TV's changes were made over: "Chart setup changed on OpenAlgo web. Select
    Sync now to see it." with Sync now;
  - nothing saved on the web: "Open the chart on OpenAlgo web once to bring its setup here";
  - a read of this run gave no answer: on a TV that synced before, "Chart setup comes from OpenAlgo web, as fetched on <day>
    at <time>" with Sync now; on one that never did, "Chart setup from OpenAlgo web will appear when OpenAlgo can be
    reached" with Sync now;
  - a device without Charts: "This device was not allowed to read charts. Sign it out and sign it in again with Charts
    ticked." (or the server's sentence), no button;
  - an app too old for the web's setup: "Update the app to use your chart setup from OpenAlgo web", no button.
- **Acceptance.** While an app open's first read is still out nothing is said. Sync now is a pill. The line never shows
  over the loading cover or a chart that cannot be shown.
- **Source.** `src/features/chart/copy.ts` (`syncNote`, `CHART_COPY`), `src/features/chart/SyncNote.tsx`
- **Tests.** `src/features/chart/copy.test.ts`, `src/features/chart/screen.test.tsx` ("under the top bar, only when it
  applies", "a TV that synced before, opened while its first read is still out", "a TV that never fetched"),
  `src/features/chart/SyncNote.test.tsx`

#### TV-SY-06 A server or grant without chart sync

- **Statement.** A server with no `chart_sync` discovery block, a profile with no sign-in record, endpoints that no longer
  name this origin, or a grant without `read:charts`: chart sync sends nothing. The chart opens on its fallback pane
  (`NSE_INDEX:NIFTY`, 5m), and Sync now is not offered (not on the line, in the pane menu or in Settings).
- **Source.** `src/core/chartsync/controller.ts`, `src/features/chart/copy.ts` (`syncNowOffered`)
- **Tests.** `src/core/chartsync/controller.test.ts` ("profiles and servers chart sync does not apply to"),
  `src/features/chart/copy.test.ts` ("Sync now is offered only where ..."), `test/appRoutes.test.tsx` ("Sync now is absent
  when chart sync is off")

#### TV-SY-07 Copies and modules are checked before use

- **Statement.** A reply this build cannot read (another envelope version) is `update_app`: the copy is kept and nothing
  applied. OpenScript modules are served to the page only when the setup lists their hash and they arrived intact; an
  indicator module is never served. The page answers script and instrument routes only while chart sync has a setup for
  it.
- **Source.** `src/core/chartsync/controller.ts`, `src/core/chartsync/modules.ts`, `src/core/chartsync/schemas.ts`,
  `src/dom/gateway/chartRoutes.ts`
- **Tests.** `src/core/chartsync/controller.test.ts` ("an envelope version this build does not read", "readModule serves only
  an OpenScript hash the setup lists"), `src/core/chartsync/modules.test.ts`, `src/core/chartsync/schemas.test.ts`,
  `src/features/chart/gateway.test.ts` ("the script and instrument routes answer only while chart sync has a setup")

### 5.9 Watchlist tiles and market depth

**Remote on the watchlist.**

| Where the focus is | Up | Down | Left / Right | OK | Back | Menu | Hint line |
|---|---|---|---|---|---|---|---|
| A tile in the top row | the shown list's tab | the tile below | the next tile | open its chart | return to the chart | the shown list's tab | `OK: open chart · Up: lists · Back: return to chart` |
| A tile in another row | the tile above | the tile below | the next tile | open its chart | return to the chart | the shown list's tab | `OK: open chart · Arrows: move · Back: return to chart` |
| A list tab | | a tile of the list's top row (the focus engine's nearest; OK focuses the first tile) | the next tab (its list shows after a 300 ms rest); stays at either end | show the list at once and focus its first tile | return to the chart | | `OK or Down: symbols · Left/Right: lists · Back: return to chart` (parts drop out when they do not apply; `Right: try again` with one list and Try again showing) |
| Try again | | | | read the lists again | return to the chart | | `OK: try again · Back: return to chart` |

#### TV-WL-01 Reaching the watchlist and back

- **Statement.** The bottom row's Watchlist opens `/watchlist` over the chart. Back returns to the chart with the focus on
  Watchlist. Back is the watchlist's only while it is in front; with nothing beneath it (a cold start onto the route),
  Back replaces the route with the chart.
- **Source.** `src/app/(app)/watchlist.tsx`, `src/features/watchlist/WatchlistScreen.tsx`
- **Tests.** `test/appRoutes.test.tsx` ("the chart's Watchlist reaches /watchlist, and Back returns to the chart"),
  `src/features/chart/screen.test.tsx` ("Back from the watchlist with no pick gives the bottom row's Watchlist the focus"),
  `src/features/watchlist/watchlist.test.tsx` ("OK and Back")

#### TV-WL-02 The web's lists

- **Statement.** The trader's OpenAlgo web watchlists, in their order, as tabs (up to 50 lists of up to 250 symbols each;
  a repeated `EXCHANGE:SYMBOL` is shown once). The shown list is a filled pill. The screen opens on the shown list, else
  the first. An empty list says "This list is empty on OpenAlgo web"; no list on the web is one empty "Watchlist".
- **Acceptance.** The line under the tabs says one of: "from OpenAlgo web"; "Update OpenAlgo to 2.0.3.9 to see your web
  watchlists" (no `watchlists` block or a 404; one tab, "Default list"); "Sign this TV in again with Charts ticked to see
  your web watchlists" (a 403, or no `read:charts` on a server with the route); "Could not fetch your web watchlists:
  showing the default list"; "Could not refresh your web watchlists: showing the last ones fetched"; "Fetching your web
  watchlists…" (at most 3,000 ms, then the default list with the could-not-fetch line). The two could-not lines have Try
  again at the right end of the tabs row.
- **Source.** `src/core/watchlists/controller.ts`, `src/core/watchlists/schemas.ts`, `src/core/watchlists/contract.ts`,
  `src/features/watchlist/copy.ts`, `src/features/watchlist/ListTabs.tsx`
- **Tests.** `src/core/watchlists/controller.test.ts`, `src/core/watchlists/schemas.test.ts`,
  `src/features/watchlist/watchlist.test.tsx` ("the lists"), `src/features/watchlist/model.test.ts` ("the line under the
  tabs"), `src/features/watchlist/ListTabs.look.test.tsx`

#### TV-WL-03 The default list

- **Statement.** A server without web watchlists shows "Default list": `NSE_INDEX:NIFTY`, `NSE_INDEX:BANKNIFTY`,
  `BSE_INDEX:SENSEX`, `NSE:RELIANCE`, `NSE:HDFCBANK`, `NSE:INFY`, `NSE:TCS`, `NSE:ICICIBANK`, `NSE:SBIN`.
- **Source.** `src/core/watchlists/contract.ts` (`DEFAULT_LIST`)
- **Tests.** `src/core/watchlists/contract.test.tsx`, `src/features/watchlist/watchlist.test.tsx` ("on 2.0.3.8: one tab
  "Default list"")

#### TV-WL-04 When the lists are read, and the TV's copy

- **Statement.** The lists are read on every app open (a cold start, or a return after 120 s or more) with the chart
  setup, as `GET` of the server's `lists_endpoint` with the device token and an ETag. The copy is kept as
  `oa.<pid>.webWatchlists` with the sign-in it was fetched under, never a token or the server's address. A 404 or an
  older server deletes the copy; a 403 deletes it; a 429, a 401 after its one retry, a 5xx or no answer keeps it. A
  429's Retry-After (60 s when it names none, at most 600 s) holds every read, Try again and app opens included.
- **Acceptance.** A copy made under another sign-in is deleted and never shown. A cold open with a copy shows it at once
  while the read is out. Sign-out deletes the copy (TV-ST-05).
- **Source.** `src/core/watchlists/controller.ts`, `src/core/services/services.tsx`
- **Tests.** `src/core/watchlists/controller.test.ts`, `src/core/services/services.test.ts` ("the web watchlists in the
  services")

#### TV-WL-05 The tiles

- **Statement.** Three columns, three rows on screen. Each tile shows the symbol (a derivative's underlying) in bold, its
  detail (the contract, such as `26000 CE 2 Dec`, else the exchange), the live price large, the change with its
  percentage in the day's colour, and the day's low-to-high bar with the price marked; a thin edge in the day's direction
  colour. With no quote the price reads `--`.
- **Acceptance.** Only the rows on screen and one either side are mounted; the window moves a row at a time. When rows
  mount, one batched `multiquotes` read seeds them so a price shows before the first tick and after the close; a newer
  tick wins. A tile re-renders only when its own values change, at most once per 250 ms window. Moving the focus renders
  no tile. After a reconnect the mounted tiles are subscribed once again.
- **Source.** `src/features/watchlist/Tile.tsx`, `src/features/watchlist/model.ts`, `src/features/watchlist/seed.ts`,
  `src/ui/tv/WindowedRows.tsx`, `src/core/realtime/useLive.ts`
- **Tests.** `src/features/watchlist/model.test.ts`, `src/features/watchlist/seed.test.tsx`,
  `src/features/watchlist/watchlist.test.tsx` ("a row at a time", "the snapshot and the ticks"),
  `src/features/watchlist/layout.test.ts`, `src/ui/tv/WindowedRows.test.tsx`

#### TV-WL-06 The depth panel follows the resting focus

- **Statement.** Beside the tiles, a panel (not focusable) shows the focused tile's market depth once the focus has
  rested on it for 300 ms: the name and contract, the live price with the day's change, a status line with "Updated
  <time>", the head `Qty Bid | Ask Qty`, 5 bid and 5 ask levels with quantity bars on one scale, the total buy and sell
  quantities with a ratio bar, Open, High, Low, Prev close, Volume and ATP, and the circuit limits when the user's broker
  sends them.
- **Acceptance.**
  - Depth comes over the WebSocket's depth mode (5 levels). While the feed is live and no priced depth tick has come
    within 2,000 ms, one REST `depth` read. While the feed is not live, depth comes from the polling engine.
  - One sentence, by precedence: an index ("Indices have no market depth", with open, high, low and close), then "Market
    closed" (the last values stay), then "Your broker sends no depth for this symbol" (with the quote's values), then
    "Market depth could not be read" (resting on the tile again reads once more).
  - A level priced 0 is not drawn. After the close, zero totals, volume and OI from a read or a poll do not replace the
    day's last values.
  - Quantities read exact below 1,000, else two figures and the Indian unit (`1.2K`, `46K`, `1.2L`, `1.5Cr`), and `99Cr`
    at most. A level's bid and ask prices are at least 16 dp apart.
  - With the focus on the tabs the panel says "Move to a symbol to see its market depth"; with the shown list empty,
    "Add symbols to this list on OpenAlgo web".
  - The panel renders at most once per 250 ms window.
- **Source.** `src/features/watchlist/DepthPanel.tsx`, `src/features/watchlist/useDepthPanel.ts`,
  `src/features/watchlist/depth.ts`, `src/ui/tv/useRested.ts`, `src/market/chart/marketOpen.ts`
- **Tests.** `src/features/watchlist/watchlist.test.tsx` ("the depth panel follows the resting focus", "the depth panel at
  any hour, with any broker", "the depth panel reads from 3 m"), `src/features/watchlist/depth.test.ts`,
  `src/ui/tv/useRested.test.tsx`, `src/market/chart/marketOpen.test.tsx`

#### TV-WL-07 OK on a tile opens its chart

- **Statement.** OK on a tile puts that symbol into the chart's active pane and returns to the chart: the grid stays as it
  was and the focus goes to that pane. A double press opens it once. It is the TV's change once the page shows it.
- **Source.** `src/features/watchlist/WatchlistScreen.tsx`, `src/features/chart/pick.ts` (`pickForChart`),
  `src/features/chart/gridStore.ts`
- **Tests.** `src/features/watchlist/watchlist.test.tsx` ("OK on a tile: pickForChart ... and router.back() once"),
  `src/features/chart/screen.test.tsx` ("a pick from the watchlist goes into the active pane"), `src/features/chart/pick.test.ts`

#### TV-WL-08 The watchlist keeps the screen awake

- **Statement.** While the watchlist is in front the screen stays awake under its own tag, `openalgo-tv-watchlist`.
- **Source.** `src/features/watchlist/model.ts` (`WATCHLIST_KEEP_AWAKE_TAG`), `src/features/watchlist/WatchlistScreen.tsx`
- **Tests.** `src/features/watchlist/watchlist.test.tsx` ("the watchlist keep-awake tag is active while the screen is in
  front"), `src/ui/tv/useKeepAwake.test.tsx`

#### TV-WL-09 Focus survives a refresh

- **Statement.** While the lists load, the focused "Fetching your web watchlists…" tab and nine empty tile frames show;
  the lists arriving give the first tile the focus. A refresh keeps the focus on the same tile when it is still listed,
  else the first tile; a refresh without the shown list shows the first list with its tab focused.
- **Source.** `src/features/watchlist/WatchlistScreen.tsx`, `src/features/watchlist/layout.ts`
- **Tests.** `src/features/watchlist/watchlist.test.tsx` ("focus is never lost when things change under it")

### 5.10 Symbol search

**Remote on the search.** The field has the first focus with the keyboard down. OK raises the TV keyboard; Done searches;
Back hides the keyboard, then returns to the chart. Down from the field reaches the rows; OK on a row opens its chart.

| Where the focus is | Hint line |
|---|---|
| The field, nothing typed, over the shown watchlist's rows | `OK: type · Down: your watchlist` |
| The field with rows found | `OK: type · Down: results` |
| The field with nothing below it | `OK: type · Back: return to chart` |
| The field with the TV keyboard up | `Done: search · Back: hide the keyboard then return to chart` |
| A row | `OK: open chart · Back: return to chart` |
| Retry | `OK: try again · Back: return to chart` |

#### TV-SR-01 Opening the search for a pane

- **Statement.** The top bar's symbol and the pane menu's Symbol open the search for that pane (`/search?pane=<id>`, the id
  encoded once and decoded once). A quick double press opens one search.
- **Source.** `src/app/(app)/search.tsx`, `src/features/chart/SearchScreen.tsx` (`searchHref`, `paneParam`)
- **Tests.** `src/features/chart/search.test.tsx` ("the pane in the route is decoded once"), `src/features/chart/screen.test.tsx`
  ("OK on the symbol goes to the search for the active pane", "a quick double press on the symbol opens one search"),
  `src/features/chart/paneMenu.test.tsx` ("Symbol goes to the search for this pane")

#### TV-SR-02 Typing a search

- **Statement.** Typing searches OpenAlgo's `search` 400 ms after the last key, the search before it aborted, and lists at
  most 50 rows as `symbol · exchange · name`, each exchange and symbol once. A search that fails is its sentence with
  Retry; one that finds nothing says "No symbols match <words>". After Retry the focus goes to the first row, or to the
  field when nothing is found. The keyboard's Done searches again at once when the last answer failed. A search never
  picks for the trader: one symbol named exactly is a row like any other.
- **Acceptance.** The request carries no API key; the device token is in its header.
- **Source.** `src/features/chart/SearchScreen.tsx`, `src/market/instruments/useSymbolSearch.ts`
- **Tests.** `src/features/chart/search.test.tsx`, `src/market/instruments/useSymbolSearch.test.tsx`

#### TV-SR-03 The watchlist before typing

- **Statement.** With nothing typed, the search lists the shown watchlist's first 50 symbols under "From your watchlist:
  <name>". With no list chosen yet the first list is offered; while the lists load, nothing is. With the shown list empty
  there is no heading. Typing replaces the rows; clearing the field brings them back.
- **Source.** `src/features/chart/SearchScreen.tsx`
- **Tests.** `src/features/chart/search.test.tsx` ("the watchlist in the search")

#### TV-SR-04 A pick goes into the pane

- **Statement.** OK on a row goes back to the chart, which puts the symbol in that pane (the active pane if that one is
  gone) once the chart is in front and ready. The grid stays as it was and the focus goes to that pane. Picking the
  symbol the pane already shows is no change. Back with no pick gives the focus back to the top bar's symbol, or to the
  pane whose menu opened the search.
- **Source.** `src/features/chart/SearchScreen.tsx`, `src/features/chart/gridStore.ts`, `src/features/chart/ChartScreen.tsx`
- **Tests.** `src/features/chart/search.test.tsx` ("Select on RELIANCE NSE stores the pick for the pane"),
  `src/features/chart/screen.test.tsx` ("the symbol search (task 9b)")

#### TV-SR-05 Typed only: no voice search

- **Statement.** Search is typed with the TV keyboard. There is no microphone button and the app holds no microphone
  permission; the remote's search and microphone keys do nothing on the chart (they belong to the TV's Assistant). The TV
  keyboard's own dictation, if it has one, still fills the field.
- **Acceptance.** No app file imports a voice module or listens for the search key; the config blocks `RECORD_AUDIO`; CI's
  APK check refuses `RECORD_AUDIO` and a `RecognizerIntent` query.
- **Source.** `app.config.ts` (`blockedPermissions`), `src/features/chart/remote.ts` (`keyOf`)
- **Tests.** `src/features/chart/search.test.tsx` ("there is no microphone", "the search says nothing about speaking"),
  `src/features/chart/screen.test.tsx` ("the remote's search and microphone keys do nothing on the chart"),
  `src/features/chart/remote.test.ts`, `test/config.test.ts`, `scripts/no-voice-input.test.mjs`

#### TV-SR-06 The keyboard hint stays true

- **Statement.** On a TV whose keyboard floats over the app and tells it nothing when it goes (Gboard for TV on the
  reference TV), the typing hint stays up after Back hides the keyboard, until the next D-pad key or OK reaches the app;
  the hint names both of Back's steps so it is true either way.
- **Source.** `src/ui/tv/TvTextField.tsx`, `src/features/chart/copy.ts` (`SEARCH_HINT.fieldTyping`)
- **Tests.** `src/features/chart/search.test.tsx` ("with no keyboardDidHide (the owner's TV) ..."), `src/ui/tv/TvTextField.test.tsx`

### 5.11 Option chain

**Remote on the option chain.**

| Where the focus is | Up / Down | Left / Right | OK | Back | Menu | Hint line |
|---|---|---|---|---|---|---|
| A leg (call or put) | the strike above or below; Up from the top leaves the ladder | call or put (stays on the ladder) | open its chart | return to the chart | the shown expiry's pill | `OK: open chart · Up/Down: strikes · Left/Right: call or put · Back: return to chart` |
| An expiry pill | Down to the strikes | move along the row (stays at either end) | show this expiry | return to the chart | | `OK: show this expiry · Left/Right: move · Down: strikes · Back: return to chart` |
| Underlying | Down to the expiries | move to View | open the picker | return to the chart | | `OK: change underlying · Left/Right: move · Down: expiries · Back: return to chart` |
| View | Down to the expiries | move | toggle Prices and Greeks | return to the chart | | `OK: show Greeks` or `OK: show prices`, with the same moves |
| The picker's field | Down to the rows | | type | hide the keyboard, then close the picker | nothing | `OK: type · Down: underlyings · Back: close` (`Done: search · Back: hide the keyboard then close` while typing) |
| A picker row | | | show its option chain | close | nothing | `OK: show its option chain · Back: close` |

"Down" is named only for what it reaches now: the expiries, the strikes, a problem's button, or nothing while the reads
are out.

#### TV-OC-01 Where the option chain opens

- **Statement.** The bottom row's Option chain opens `/optionchain?exchange=<EX>&symbol=<SYM>` for the active pane's
  instrument, each part encoded (`/optionchain` before the chart is ready), once on a double press. It opens on that
  instrument's underlying on its options exchange: a listed index on its index exchange, an NSE stock, an NFO contract's
  underlying, a BFO contract's when it is a listed BSE index, an MCX, CDS or CRYPTO contract's on its own exchange;
  anything else (a BSE stock, an unlisted index, a spot crypto pair) opens NIFTY on NFO. Back returns to the chart with the
  focus on Option chain.
- **Source.** `src/app/(app)/optionchain.tsx`, `src/features/chart/away.ts`, `src/market/options/target.ts` (`chainTargetOf`,
  `DEFAULT_TARGET`)
- **Tests.** `src/market/options/target.test.ts`, `src/features/chart/screen.test.tsx` ("Option chain opens
  /optionchain?exchange=NFO&symbol=NIFTY02DEC2626000CE"), `test/appRoutes.test.tsx` ("the chart reaches the option chain"),
  `src/features/optionchain/optionchain.test.tsx` ("the chain")

#### TV-OC-02 The screen

- **Statement.** Top to bottom: a header with "Underlying: <name>", the live spot with its change in the day's colour,
  and the view pill (`View: Prices` or `View: Greeks`); the expiry row, nearest first, the shown one a filled pill; the
  column head; the ladder of 21 strikes (10 each side of the ATM) plus the spot row, 7 rows on screen, the ATM row
  centred; a footer "PCR <n> · CE OI <n> · PE OI <n> · Updated <time>"; the hint line.
- **Acceptance.** A 40-character underlying gives up width with an ellipsis; the spot, its change and the view keep theirs.
  The fullest ladder row and header fit 864 dp. Only the rows on screen and one either side are mounted.
- **Source.** `src/features/optionchain/OptionChainScreen.tsx`, `src/features/optionchain/StrikeRow.tsx`,
  `src/features/optionchain/ExpiryRow.tsx`, `src/features/optionchain/layout.ts`, `src/features/optionchain/model.ts`
  (`footerLine`)
- **Tests.** `src/features/optionchain/optionchain.test.tsx` ("the chain"), `src/features/optionchain/layout.test.ts`,
  `src/features/optionchain/ExpiryRow.test.tsx`, `src/features/optionchain/useOptionChain.test.tsx` ("reads the expiries,
  then the nearest expiry's chain with with_greeks true and strike_count 10")

#### TV-OC-03 Prices and Greeks

- **Statement.** View: Prices shows `OI · IV · Change · LTP | Strike | LTP · Change · IV · OI`; View: Greeks shows `Vega ·
  Theta · Gamma · Delta | Strike | Delta · Gamma · Theta · Vega`. The in-the-money halves (calls below the spot, puts above
  it) are shaded; the ATM strike is marked in ink with on-ink words, never in the focus ring's colour. IV and the Greeks
  are the server's (`with_greeks`); the TV does not reprice them.
- **Source.** `src/features/optionchain/StrikeRow.tsx`, `src/features/optionchain/cells.ts`, `src/features/optionchain/copy.ts`
  (`LADDER_HEAD`)
- **Tests.** `src/features/optionchain/optionchain.test.tsx` ("View: Prices shows OI, IV, Change and LTP each side", "the
  in-the-money fill tells from the others"), `src/features/optionchain/model.test.ts` ("the ladder")

#### TV-OC-04 Live data on the chain

- **Statement.** While the feed is live, the legs on mounted rows hold live LTP quotes (at most 18) and the header's spot is
  live. While it is not live, the legs show the chain poll's values and register no polling of their own. The chain is
  read every 30,000 ms while the feed is live, every 5,000 ms (home) or 10,000 ms (tunnel) while polling; while the options
  exchange is closed it is read once when the screen opens or the expiry changes, and not polled. The ladder's spot row,
  ATM and shading follow the latest chain read, so a spot tick never re-renders a strike row.
- **Acceptance.** A live tick renders only the half that holds its quote (none of its cells in the Greeks view); legs and
  the spot commit at most once per 250 ms window. Leaving releases every quote and stops the poll; superseded reads are
  aborted.
- **Source.** `src/features/optionchain/useOptionChain.ts`, `src/market/options/live.ts` (`CHAIN_REFRESH_LIVE_MS`),
  `src/core/realtime/polling.ts` (`POLL_RATES.optionchain`)
- **Tests.** `src/features/optionchain/useOptionChain.test.tsx` ("live: the chain every 30,000 ms; polling home: 5,000;
  tunnel: 10,000", "NFO at 18:00 IST: one read and no poll"), `src/features/optionchain/optionchain.test.tsx` ("feed live: only
  mounted rows' legs hold mode-1 quotes", "the option chain's finishing fixes"), `src/features/optionchain/model.test.ts`
  ("the poll"), `src/market/options/live.test.ts`

#### TV-OC-05 The focus on the chain

- **Statement.** A new chain (the first, another expiry or underlying, Try again) gives the focus to its ATM call (its put
  when the strike lists no call), its row centred, but only while the remote has not moved since the chain was asked for;
  OK is not a move. After a refresh the focus stays on the same strike and side; if the strike is gone, the nearest
  strike's same side takes it. Down from the expiries lands on the focused leg. The Menu key gives the shown expiry's pill
  the focus from anywhere on the screen (Underlying while no pill shows; nothing while the picker is open).
- **Source.** `src/features/optionchain/OptionChainScreen.tsx`, `src/features/optionchain/model.ts`
- **Tests.** `src/features/optionchain/optionchain.test.tsx` ("the focus when things change under it", "Menu gives the shown
  expiry's pill the focus", "the first chain lands after Down to the expiries and Right twice", "OK on the shown expiry
  gives the focus to the ATM put")

#### TV-OC-06 The underlying picker

- **Statement.** Underlying opens a side panel (360 dp) that keeps the focus while open: a framed field "Search for an
  underlying" with the first focus, then at most 50 rows under "Indices" (NIFTY, BANKNIFTY, FINNIFTY, MIDCPNIFTY,
  NIFTYNXT50, SENSEX, BANKEX, SENSEX50) and "From your watchlist" (the shown list's underlyings, each once; a symbol that
  opens no chain, such as a BSE stock, an unlisted index or a spot crypto pair, is left out; an NSE stock is listed
  whether or not it has options), read as `NIFTY · NFO`. Typing searches as the symbol search does; nothing found says "No
  underlyings match <words>"; a failure says its sentence with Retry. Picking the underlying already shown reads its
  chain again. Back closes the picker and gives Underlying the focus.
- **Acceptance.** While the picker is open a chain that lands behind it takes no focus.
- **Source.** `src/features/optionchain/UnderlyingPicker.tsx`, `src/market/options/target.ts` (`INDEX_OPTION_UNDERLYINGS`,
  `pickerTargets`)
- **Tests.** `src/features/optionchain/optionchain.test.tsx` ("the underlying picker"), `src/market/options/target.test.ts`

#### TV-OC-07 Problems on the chain

- **Statement.** One sentence and one button, never a spinner. No expiries: "No option expiries for <underlying>." with
  Change underlying (opens the picker). A failed read, or an expiry with no strikes ("No strikes for <underlying>
  <expiry>."): its sentence with Try again. A refresh that fails keeps the rows and the footer says "Couldn't refresh at
  <time>. Retrying." While the first reads are out the header, empty pills and empty rows show.
- **Source.** `src/features/optionchain/OptionChainScreen.tsx`, `src/features/optionchain/model.ts` (`noExpiries`,
  `refreshFailed`)
- **Tests.** `src/features/optionchain/optionchain.test.tsx` ("problems and loading"), `src/features/optionchain/useOptionChain.test.tsx`
  ("a failed refresh keeps the rows", "no expiries: ready with list []")

#### TV-OC-08 The expiry list stays current

- **Statement.** The expiry list is fresh for 15 minutes within its IST day (an empty one for 30 s), read again at the IST
  day change and at the market's open. A re-read that lists none never replaces a list that has expiries; one that drops
  the shown expiry replaces the list only once that expiry's cut-off has passed, once its chain has failed 3 reads in a
  row, or when the trader pressed Try again. Cut-offs: NFO 15:30, CDS 12:30, MCX 23:30 IST.
- **Source.** `src/features/optionchain/useOptionChain.ts` (`DROPPED_EXPIRY_FAILS`), `src/features/optionchain/model.ts`
  (`EXPIRY_FRESH_MS`, `EXPIRY_EMPTY_RECHECK_MS`), `src/market/options/expiry.ts`
- **Tests.** `src/features/optionchain/useOptionChain.test.tsx` ("the list of expiries stays current while the screen is
  open", "a re-read never replaces a good list with an empty one"), `src/features/optionchain/model.test.ts`,
  `src/market/options/expiry.test.ts`

#### TV-OC-09 A leg opens its chart; the chain keeps the screen awake

- **Statement.** OK on a leg puts that contract into the chart's active pane and returns to the chart; the grid stays and
  the focus goes to that pane. While the chain shows (and while it loads) the screen stays awake under
  `openalgo-tv-option-chain`; the tag is released while the chain cannot be shown.
- **Source.** `src/features/optionchain/OptionChainScreen.tsx`, `src/features/optionchain/model.ts`
  (`OPTION_CHAIN_KEEP_AWAKE_TAG`), `src/features/chart/pick.ts`
- **Tests.** `src/features/optionchain/optionchain.test.tsx` ("OK on a call: pickForChart", "the option chain keep-awake tag
  is active while the chain shows"), `src/features/chart/screen.test.tsx` ("a leg picked on the option chain goes into the
  active pane")

#### TV-OC-10 Nothing on the chain trades

- **Statement.** No focusable element names Buy, Sell or an order, and there is no order ticket.
- **Source.** `src/features/optionchain/*`
- **Tests.** `src/features/optionchain/optionchain.test.tsx` ("no focusable element names Buy, Sell or an order, and there is
  no ticket"), `scripts/no-orders.test.mjs`

### 5.12 Settings

**Remote in Settings.** Up and Down move between the pills; OK acts; Back returns to the chart. While the sign-out confirm
shows, Left and Right move between Cancel and Sign out and Back keeps the TV signed in wherever the focus is. Hints:
`OK: switch theme · Down: move · Back: return to chart`, `OK: sync now · Up/Down: move · Back: return to chart`, `OK: sign
out · Up: move · Back: return to chart`, `OK: stay signed in · Right: sign out · Back: stay signed in`, `OK: sign out of this
TV · Left: stay signed in · Back: stay signed in`; while Sync now runs, `Syncing with OpenAlgo web · Up/Down: move · Back:
return to chart`; with the confirm open, the theme and Sync now hints end `Back: stay signed in`; while the sign-out runs,
`Signing out of this TV…`; on the could-not-reach notice, `OK: continue · Back: continue` (Back there opens the server
step, as Continue does).

#### TV-ST-01 What Settings shows

- **Statement.** The top bar's Settings opens Settings over the chart: Server address, OpenAlgo version, App version and
  Theme, then the chart setup rows (TV-ST-03, TV-ST-04) and Sign out. The server address and versions read in the
  monospace face.
- **Acceptance.** The OpenAlgo version is the one the server names each time Settings opens (its keyless `/auth/app-info`),
  kept on the profile when it changed; until it answers, the version kept at sign-in, or "Checking…" when none was kept;
  "Unknown" only when the server names none. Back with no change gives the top bar's Settings the focus.
- **Source.** `src/app/(app)/settings.tsx`, `src/features/account/copy.ts` (`SETTINGS_COPY`), `src/core/services/services.tsx`
- **Tests.** `test/appRoutes.test.tsx` ("Settings"), `src/core/services/services.test.ts` ("OpenAlgo's version, as the server
  names it now"), `test/settingsLook.test.tsx`

#### TV-ST-02 Theme

- **Statement.** Theme reads Dark or Light; OK switches it. Dark is the default (a stored "system" reads as dark), and the
  choice is kept on the TV. The theme pill has the screen's one preferred focus.
- **Source.** `src/app/(app)/settings.tsx`, `src/core/config/prefs.ts`, `src/ui/theme.tsx`
- **Tests.** `test/appRoutes.test.tsx` ("the theme toggles between Dark and Light and is persisted", "the theme row has the
  one preferred focus"), `src/ui/theme.test.tsx`, `src/core/config/prefs.test.ts`

#### TV-ST-03 Chart setup and Sync now

- **Statement.** Only where chart sync applies, Chart setup says chart sync's status in words, then "Synced at <time>"
  ("Synced on <day> at <time>" when not today, IST), or with the TV's own changes on the chart, "Changes made on this
  TV, based on OpenAlgo web's setup of <time>". Sync now runs TV-SY-04 and reads "Syncing…" until it has run; a press
  meanwhile starts nothing more. Sync now is absent where chart sync is off, for a device without Charts, and for an app
  too old for the web's setup.
- **Source.** `src/app/(app)/settings.tsx`, `src/features/account/copy.ts`, `src/features/chart/copy.ts` (`statusLine`)
- **Tests.** `test/appRoutes.test.tsx` ("Settings: the chart's setup from OpenAlgo web"), `src/features/account/copy.test.ts`

#### TV-ST-04 Left out on this TV

- **Statement.** Only when there is something to say: each study the chart left out with its reason on the chart that has
  it (such as "rsi_div (could not be compiled) on NIFTY"), how many of the web layout's charts show (over the web's
  layout only), and "Drawings on <n> instruments stayed on OpenAlgo web."
- **Source.** `src/app/(app)/settings.tsx`, `src/features/chart/copy.ts` (`droppedLine`)
- **Tests.** `test/appRoutes.test.tsx` ("the left-out list shows rsi_div (could not be compiled) on p0", "over a layout the TV
  picked, the left-out list does not say 'Showing 4 of the 8 charts…'"), `src/features/chart/copy.test.ts`

#### TV-ST-05 Sign out

- **Statement.** Sign out asks first: "Sign out of OpenAlgo on this TV?" with Cancel (first focus) and Sign out. Cancel or
  Back changes nothing. Sign out revokes the device on OpenAlgo through the running session, then deletes the tokens and
  marker, chart sync's copy, the desk and the web watchlists' copy, keeps the profile (so the server step pre-fills its
  address) and opens the server step.
- **Acceptance.** While it runs the hint says "Signing out of this TV…" and Back waits for it. When OpenAlgo cannot be
  reached the tokens are deleted all the same and the screen says "Could not reach OpenAlgo to sign this TV out there. It
  will be signed out on this TV only; remove '<device name>' on the OpenAlgo web's Connected devices page." with Continue.
  A store that cannot delete says "Could not sign out. Try again." and stays. The refresh token goes to the revocation
  endpoint only, never a log. OpenAlgo's 4403 close during the revoke sends the TV to the server step exactly once.
- **Source.** `src/features/account/signOut.ts`, `src/app/(app)/settings.tsx`, `src/core/services/services.tsx`
- **Tests.** `src/features/account/signOut.test.ts`, `test/appRoutes.test.tsx` ("Select on Sign out asks first", "Sign out
  revokes at the server", "with the server unreachable", "Sign out with the live feed on"), `test/signInCycle.test.tsx`,
  `test/settingsLook.test.tsx`

#### TV-ST-06 Settings lets the screensaver run

- **Statement.** Settings holds no keep-awake: with Settings over the chart, the chart's tag is released and the TV's
  screensaver may start. There is no keep-awake setting.
- **Source.** `src/features/chart/ChartScreen.tsx`, `src/features/chart/useChartKeepAwake.ts`
- **Tests.** `src/features/chart/keepAwake.test.tsx` ("deactivates when Settings covers it"), `src/features/chart/screen.test.tsx`
  ("Settings over it lets the screensaver run")

#### TV-ST-07 Settings reads as the v3 board

- **Statement.** Each row's label in the secondary text and value in the text colour with a rule under it; pills on the
  surface with the line edge (Sign out's words in the loss colour) and the accent ring when focused; the hint line's keys
  bold.
- **Source.** `src/app/(app)/settings.tsx`
- **Tests.** `test/settingsLook.test.tsx`

### 5.13 Live data

#### TV-LD-01 One socket, prices only

- **Statement.** One WebSocket per server, at the address discovery names, authenticated with the device's access token
  (never logged), kept alive with an application ping every 25 s. It carries quotes and depth only and never asks for the
  order stream; an order frame is dropped.
- **Source.** `src/core/realtime/wsClient.ts`, `src/core/realtime/protocol.ts`, `src/features/onboarding/saveSignIn.ts`
- **Tests.** `src/core/realtime/wsClient.test.ts` ("B3", "B4", "B5 (TV) an order_update frame is dropped"),
  `src/core/realtime/wsClient.device.test.ts`, `src/core/services/services.test.ts` ("no order subscribe frame is ever sent")

#### TV-LD-02 Reconnects and the hand-off to polling

- **Statement.** A dropped socket reconnects with backoff (1, 2, 4, 8, 16, then 30 s). After 10 consecutive failures the
  feed polls; in the foreground polling retries the socket on its own every 10 minutes. A feed that was live this session
  never hands off: it waits out the outage at 30 s. While REST gets no reply either, the reconnects do not hand off. No
  frame within 10 s of a ping reconnects; silence on an open exchange reconnects.
- **Source.** `src/core/realtime/wsClient.ts`
- **Tests.** `src/core/realtime/wsClient.test.ts` ("B7", "B8", "B9")

#### TV-LD-03 The polling fallback

- **Statement.** When the socket is not carrying a symbol, REST polling fills the tick store: quotes, depth and chart LTP
  every 2 s at home and 5 s on a tunnel, five times slower while every polled symbol's market is closed; the option chain
  every 5 s at home and 10 s on a tunnel. Overlapping consumers make one deduplicated call per tick, in batches of 100.
  Nothing polls while the app is inactive.
- **Source.** `src/core/realtime/polling.ts` (`POLL_RATES`), `src/core/config/urlRules.ts` (`pollNetwork`)
- **Tests.** `src/core/realtime/polling.test.ts`, `src/core/config/urlRules.test.ts` ("pollNetwork")

#### TV-LD-04 The app in the background

- **Statement.** After 30 s in the background the socket closes; back in front it reconnects and subscribes again. Polling
  stops in the background and resumes in front.
- **Source.** `src/core/realtime/wsClient.ts` (`backgroundDropMs`), `src/core/services/services.tsx`
- **Tests.** `src/core/realtime/wsClient.test.ts` ("B10"), `src/core/services/services.test.ts` ("in the background the socket
  closes after 30 s")

#### TV-LD-05 The user's broker session

- **Statement.** While the server's broker session is logged out (as when a server ends it at 03:00 IST) and the app is in
  front, the TV pings once a minute; the morning login brings the feed back. A broker error from the socket closes it until
  the session is back.
- **Source.** `src/core/services/services.tsx` (`BROKER_RECHECK_MS`), `src/core/credentials/status.ts`
- **Tests.** `src/core/services/services.test.ts` ("the minute broker check"), `src/core/credentials/status.test.ts`,
  `src/core/realtime/wsClient.test.ts` ("B6 a BROKER_* error")

#### TV-LD-06 Candles as OpenAlgo web builds them

- **Statement.** Each pane builds and repairs its live candles as OpenAlgo web's `/trading` does (the phone's code): every
  tick goes on the candle of its own trade time (a tick without a time by when it arrived), bucketed in its exchange's
  session (NSE hourly candles at 09:15 to 15:15, MCX to 23:00, crypto on the UTC hour); a tick outside the session opens no
  candle. The tail is checked against history every 30 s while shown, 2.5 s after each candle closes and twice more 5 s
  apart while history lags, and at once after a gap that skipped whole candles, when the socket opens, when the app's feed
  is live again, and when the pane is shown again. A closed candle takes history's values; the forming one keeps its live
  close, the wider high and low and the larger volume. Daily, weekly and monthly charts build nothing live.
- **Acceptance.** Two panes on one instrument share one subscription; an answer for an earlier symbol or interval is
  dropped. A hidden pane neither polls nor repairs.
- **Source.** `src/dom/chart/liveCandles.ts`, `src/dom/chart/paneFeeds.ts`, `src/dom/chart/liveSocket.ts`,
  `src/dom/gateway/wsEmulation.ts`
- **Tests.** `src/dom/chart/liveCandles.test.ts`, `src/dom/chart/paneFeeds.test.ts`, `src/dom/chart/liveSocket.test.ts`,
  `src/dom/gateway/wsEmulation.test.ts`, `src/dom/chart/grid.test.ts` ("FEED_OPEN ... refreshes each shown pane once", "two
  panes on one instrument share one subscription", "before the open a pre-open tick ... makes no candle")

#### TV-LD-07 Market hours

- **Statement.** Whether a market is open comes from the server's calendars (`market/timings` and `market/holidays`), read
  once per services container and anchored to IST; until they are read, fixed hours answer (NSE, BSE and their indices
  09:15 to 15:30, NFO and BFO to 15:40, CDS and BCD 09:00 to 17:00, MCX, NCO and MCX_INDEX 09:00 to 23:55, weekdays;
  CRYPTO always). An open screen checks again every 60,000 ms. An index follows its exchange. An exchange neither source
  knows counts as closed.
- **Source.** `src/market/chart/calendar.ts`, `src/market/chart/marketOpen.ts`, `src/core/realtime/marketHours.ts`
- **Tests.** `src/market/chart/calendar.test.ts`, `src/market/chart/marketOpen.test.tsx`, `src/core/realtime/marketHours.test.ts`

#### TV-LD-08 Every read is scoped and paced

- **Statement.** Every `/api/v1` call is checked against the device's grant before it is sent; an account read or an order
  write is refused unsent. Requests time out after 15 s, history after 30 s. A ban stops all traffic, the live feed
  included, until the app is next started (a cold start or a new sign-in): nothing clears it while the app runs; an open
  held while banned goes once it is cleared.
- **Source.** `src/core/auth/scopes.ts` (`ENDPOINT_SCOPE`, `refusalFor`), `src/core/http/endpoints.ts`, `src/core/http/client.ts`
- **Tests.** `src/core/auth/scopes.test.ts`, `src/core/http/client.test.ts`, `src/core/http/client.bearer.test.ts`,
  `src/core/http/scheduler.test.ts` ("B8 Halt"), `src/core/services/services.test.ts` ("an open held while banned starts
  when the ban lifts", where the test clears the ban itself)

## 6. Non-functional requirements

### 6.1 Remote-first UX and focus

#### TV-UX-01 The remote reaches everything

- **Statement.** Every screen works with the arrows, OK and Back alone. Menu, Play/Pause and the channel keys are shortcuts
  only. No screen traps focus; Back always goes one step back. The remote's key downs reach JS (a config plugin turns on
  key-down events), and a held key is one step per key down.
- **Source.** `plugins/withKeyDownEvents.js`, `src/features/chart/remote.ts`, each screen's Back handling
- **Tests.** `src/features/chart/remote.test.ts`, `src/features/chart/screen.test.tsx`, `src/features/watchlist/watchlist.test.tsx`,
  `src/features/optionchain/optionchain.test.tsx`; on the reference TV, the first-time walk of design 5.0 (manual)

#### TV-UX-02 One focus ring

- **Statement.** Whatever the remote is on shows the same 3 dp ring in the accent colour (pink in dark, a deeper magenta in
  light) and grows to 1.05 over 150 ms; a pane overlay keeps the ring without the grow; a pane the remote is inside shows a
  6 dp ring. The shown watchlist tab and expiry are filled pills, told apart from the ring. A disabled control is dimmed
  and skipped by the focus engine. A control's preferred-focus flag is decided as it is made.
- **Source.** `src/ui/tv/Focusable.tsx`, `src/ui/tv/TvButton.tsx`, `src/features/chart/PaneOverlay.tsx` (`ENTERED_RING`),
  `src/ui/v3-tokens.ts`
- **Tests.** `src/ui/tv/Focusable.test.tsx`, `src/ui/tv/TvButton.test.tsx`, `src/ui/focusRing.test.ts`,
  `src/features/chart/PaneOverlay.test.tsx`

#### TV-UX-03 Focus is never lost

- **Statement.** A screen never leaves no view focused: panels make exactly one view preferred, returns to the chart ask for
  the focus (TV-CH-12), and refreshes keep or move the focus to a near place (TV-WL-09, TV-OC-05).
- **Source.** `src/features/chart/PaneMenu.tsx`, `src/ui/tv/focusAsk.ts`, `src/features/watchlist/WatchlistScreen.tsx`,
  `src/features/optionchain/OptionChainScreen.tsx`
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("the focus stays in the menu as a panel changes", "every panel of the menu
  makes exactly one view ... the preferred one"), `src/features/chart/screen.test.tsx`, `src/features/watchlist/watchlist.test.tsx`

#### TV-UX-04 One hint line, in words

- **Statement.** Each signed-in screen has one hint line at the bottom saying what the keys do where the focus is, in words
  (no glyphs or emoji): the key before the colon bold in the text colour, the action in the secondary colour, the dots in
  the tertiary. The onboarding screens draw none (section 10).
- **Source.** `src/ui/tv/TvHint.tsx`, the screens' copy files
- **Tests.** `src/ui/tv/TvHint.test.tsx`, `src/features/watchlist/model.test.ts` ("no hint names a glyph: words only"),
  `src/features/chart/copy.test.ts`

#### TV-UX-05 Short menus, most used first

- **Statement.** The pane menu holds seven items at most; the bottom row starts with Watchlist, the most used.
- **Source.** `src/features/chart/PaneMenu.tsx`, `src/features/chart/ChartToolbar.tsx`
- **Tests.** `src/features/chart/paneMenu.test.tsx` ("the menu lists the seven items with Symbol focused")

### 6.2 Readability at TV distance

#### TV-RD-01 Laid out for 960 x 540 dp

- **Statement.** Every screen sits inside the TV safe area: 48 dp at the sides and 27 dp top and bottom, a content box of
  864 x 486 dp. Fit tests measure each screen's fullest state (the longest link, code, error, symbol and option, a focused
  button grown) in Roboto, a medium or semibold line a tenth wider, and the top bar in the faces the reference TV draws.
- **Source.** `src/ui/tv/box.ts`, `src/ui/tv/Screen.tsx`, `src/ui/tv/TvFrame.tsx`
- **Tests.** `src/ui/tv/Screen.test.tsx`, `src/ui/tv/TvFrame.test.tsx`, `src/features/onboarding/noticeFit.test.tsx`,
  `src/features/onboarding/deviceLook.test.tsx`, `src/features/watchlist/layout.test.ts`, `src/features/optionchain/layout.test.ts`,
  `src/features/chart/screen.test.tsx` ("measured in the faces the TV draws ...")

#### TV-RD-02 Type sizes

- **Statement.** The type scale is caption 16, body 20, heading 26, title 34 and the sign-in code 44 (sp), with line heights
  of `ceil(1.2 x size)`. No text on the watchlist or the option chain is below the caption size. No number or word is ever
  cut: a row with too little room leaves out whole items, the least useful first.
- **Source.** `src/ui/tokens.ts` (`type`), `src/ui/tv/box.ts` (`lineOf`), `src/dom/chart/statusFit.ts`
- **Tests.** `src/features/watchlist/layout.test.ts` ("the text sizes"), `src/features/optionchain/layout.test.ts` ("the
  fullest ladder row fits"), `src/features/onboarding/deviceLook.test.tsx`,
  `src/dom/chart/statusFit.test.ts`; reading from 3 m on the reference TV (manual, design 5.2 and 5.4 record what was and was
  not read)

### 6.3 Contrast and colour

#### TV-CO-01 Contrast

- **Statement.** Text is at least 4.5:1 against what is drawn behind it, tints and fills included; the focus ring is at least
  3:1 against every ground, and a control's edge at rest and its ring when focused are 3:1 apart. Both themes are tested.
- **Source.** `src/ui/v3-tokens.ts`, `src/ui/theme.tsx`
- **Tests.** `src/ui/tv/TvButton.test.tsx` ("WCAG 2.4.13 ..."), `src/features/watchlist/watchlist.test.tsx` ("the day's range
  bar's track reads from 3 m", "in the light theme the loading tile frames ... are visible"), `src/features/watchlist/ListTabs.look.test.tsx`,
  `src/features/optionchain/optionchain.test.tsx` ("the in-the-money fill tells from the others, every number reads on both"),
  `src/ui/tv/TvTextField.test.tsx`

#### TV-CO-02 What a colour means

- **Statement.** BUY is blue and SELL is orange wherever a direction is shown (depth bars, the ratio bar); PROFIT is green
  and LOSS is red (candles, the day's change, a tile's edge). Change text uses the day's text colour, at 4.5:1 or more.
- **Source.** `src/ui/v3-tokens.ts`, `src/ui/theme.tsx`, `src/dom/chart/theme.ts`
- **Tests.** `src/ui/v3-tokens.test.ts`, `src/ui/theme.test.tsx`, `src/dom/chart/chart.test.ts` ("theme"),
  `src/features/watchlist/watchlist.test.tsx` ("a rising tile's edge ...", "bid bars are the buy soft tint")

### 6.4 Memory and performance on a 1,842 MB, 32-bit TV

#### TV-PF-01 The grid cap and the memory limit

- **Statement.** The chart holds at most four live panes (`TV_MAX_PANES`); panes past the cap are never built, and one
  WebView means a TV never holds two chart pages. At four panes, app plus renderer memory (PSS) stays at or under 420 MB
  with no renderer loss and no low-memory kill over a 30-minute soak (ruling M3-R4). The cap drops to two above 550 MB or on
  any kill, and may rise to six only after four panes measure at or under 300 MB and the owner agrees.
- **Measured** (reference TV, 2 Dec 2026): a fresh 4-pane chart 280 to 309 MB; after use 382 to 409 MB with no upward trend;
  the watchlist 289 to 337 MB; the option chain 307 to 336 MB; one pane full screen 298.7 MB; MemAvailable never under 702 MB.
- **Source.** `src/core/chartsync/contract.ts` (`TV_MAX_PANES`), `scripts/tv-check.mjs` (`mem`)
- **Tests.** `src/core/chartsync/projectGrid.test.ts` ("at the TV's cap (four)"), `scripts/tv-check.test.mjs` ("mem reads
  dumpsys meminfo"); the measurement itself is manual (design 6.3)

#### TV-PF-02 Nothing runs that is not shown

- **Statement.** Hidden and covered panes give up their subscriptions and polls (TV-CH-04, TV-CH-14); bar caps hold memory
  (TV-IV-04); the watchlist mounts only the rows on screen and one either side and reads depth for one symbol at a time
  (TV-WL-05, TV-WL-06); the option chain mounts only the rows shown and one either side (TV-OC-02).
- **Tests.** as in the requirements named

#### TV-PF-03 Renders are paced

- **Statement.** Live values commit under one ticker per screen, at most once per 250 ms window; a tile or a ladder half
  renders only when its own values change; moving the focus renders no tile or strike row.
- **Source.** `src/core/realtime/useLive.ts` (`LIVE_EVERY_MS`), `src/core/realtime/tickStore.ts`
- **Tests.** `src/core/realtime/useLive.test.tsx`, `src/core/realtime/tickStore.test.ts`, `src/features/watchlist/watchlist.test.tsx`
  ("20 RELIANCE ticks in 1,000 ms", "moving the focus across 6 tiles calls tileModel for none of them"),
  `src/features/optionchain/optionchain.test.tsx` ("ten live ticks on the focused leg render its half alone")

#### TV-PF-04 Bundle budgets

- **Statement.** Each exported bundle grows at most 5% over its committed baseline and never past its limit (Android
  7,000,000 bytes, the chart page 2,330,000, the chart runtime 742,835); growth past 5% needs a rebaseline commit that
  says why, and a rebaseline never raises a limit. The TV ships exactly one DOM page.
- **Source.** `bundle-baseline.json`, `scripts/check-bundles.mjs`, `scripts/check-dom-export.mjs`
- **Tests.** `scripts/check-bundles.test.mjs`, `scripts/check-dom-export.test.mjs`

### 6.5 Security

#### TV-SE-01 Charting-only scopes

- **Statement.** The TV requests `read:market read:charts` only, keeps only those of any grant, and refuses unsent any
  account read or order write (TV-SI-01, TV-SI-05, TV-LD-08).
- **Tests.** `src/core/auth/tv.test.ts`, `src/core/auth/scopes.test.ts`

#### TV-SE-02 Tokens stay in the Keystore

- **Statement.** The device and refresh tokens live only in the Android Keystore through expo-secure-store
  (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`), as one secure item per profile. They never reach the WebView, a bridge message, a
  log, a crash report, a test snapshot or a backup (`allowBackup` is false). No API key is typed or stored on the TV.
- **Source.** `src/core/auth/tokenStore.ts`, `src/core/credentials/bindings.ts`, `src/core/log/logger.ts`, `app.config.ts`
- **Tests.** `src/core/auth/tokenStore.test.ts`, `src/core/credentials/bindings.test.ts`, `src/core/log/logger.test.ts`,
  `src/core/watchlists/controller.test.ts` ("the token stays out"), `src/core/credentials/status.test.ts` ("the serialized state
  never contains the token"), `src/features/chart/tvDesk.test.ts` (the desk holds no address, token or key),
  `test/config.test.ts`

#### TV-SE-03 The chart page holds no secret

- **Statement.** The chart's WebView loads only the bundled page, blocks navigation, refuses every link, runs under a content
  security policy with no `eval`, no `blob:` scripts and no workers, and is never focusable. The page holds no token, no
  server address and no socket: history, search and ticks cross the typed bridge, which refuses storage and intent
  messages. Import boundaries keep `src/core/auth` and `src/core/chartsync` out of the page's reach.
- **Source.** `src/dom/web/csp.ts`, `src/dom/web/links.ts`, `src/dom/bridge/DomHost.tsx`, `scripts/patch-dom-webview.mjs`,
  `.dependency-cruiser.cjs`
- **Tests.** `src/dom/web/web.test.ts`, `src/dom/bridge/domHost.test.tsx`, `src/dom/bridge/schemas.test.ts`,
  `scripts/patch-dom-webview.test.mjs`, `scripts/boundaries.test.mjs`, `scripts/check-dom-export.test.mjs`,
  `src/features/chart/screen.test.tsx` ("nothing secret near the page")

#### TV-SE-04 No order can be placed

- **Statement.** No order call exists in the chart page, the chart, the watchlist, the option chain, chart sync, live data or
  market code, and no focusable element names Buy, Sell or an order.
- **Tests.** `scripts/no-orders.test.mjs`, `src/features/watchlist/watchlist.test.tsx` ("no focusable element names Buy, Sell or
  an order"), `src/features/optionchain/optionchain.test.tsx` ("no focusable element names Buy, Sell or an order")

#### TV-SE-05 No microphone

- **Statement.** The app never records: `RECORD_AUDIO` is blocked, no code starts voice input, and CI refuses an APK that asks
  for the microphone (TV-SR-05).
- **Tests.** `scripts/no-voice-input.test.mjs`, `test/config.test.ts`

#### TV-SE-06 Secret scans

- **Statement.** CI scans the git history and the exported bundles with gitleaks, scans the bundles for key-shaped values,
  and the TV check scans a logcat dump for a refresh token, a Bearer credential or a 64-hex run. `gitleaks git --redact` runs
  before every push.
- **Source.** `.github/workflows/ci.yml`, `scripts/check-bundle-keys.mjs`, `scripts/tv-check.mjs`, `CLAUDE.md`
- **Tests.** `scripts/check-bundle-keys.test.mjs`, `scripts/tv-check.test.mjs` ("scanLog reports a refresh token ...")

#### TV-SE-07 A lost TV is signed out from the web

- **Statement.** On OpenAlgo web's Connected devices the trader signs a lost, sold or given-away TV out; at its next token
  refresh (an `invalid_grant`) the TV deletes its tokens and goes to the server step. Sign out on the TV revokes it on the
  server too (TV-ST-05).
- **Source.** server feature; `src/core/auth/session.ts`, `src/features/account/signOut.ts`
- **Tests.** `src/core/auth/session.test.ts` ("invalid_grant signs out ..."), `src/features/account/signOut.test.ts`; the
  web side is OpenAlgo's (manual)

### 6.6 Reliability

#### TV-RL-01 Every unreachable state says one sentence and offers one way on

- **Statement.** Server step: an error line under the field. Code screen: "Can't reach the server. Still trying…". Chart:
  the pane notice with Reload; chart sync's line with Sync now. Watchlist: a could-not line with Try again. Depth: "Market
  depth could not be read". Option chain: Try again, and the footer's "Couldn't refresh". Settings: the unreachable sign-out
  notice. Loading shows the screen's layout, never an endless spinner.
- **Tests.** the tests of TV-ON-04, TV-SI-03, TV-CH-09, TV-SY-05, TV-WL-02, TV-WL-06, TV-OC-07, TV-ST-05

#### TV-RL-02 Recovery without the trader

- **Statement.** The feed reconnects (TV-LD-02); panes in trouble reload once when OpenAlgo is reachable again (TV-CH-09);
  missed candles are filled when the feed returns or the TV wakes (TV-LD-06); a killed renderer is rebuilt (TV-CH-10); a
  broker session that comes back brings the feed back (TV-LD-05).
- **Tests.** as in the requirements named

#### TV-RL-03 Rate limits and bans are respected

- **Statement.** A 429's Retry-After holds the watchlists' reads; the device poll slows on `slow_down` and 429; any other
  read waits behind a gate on that endpoint that grows from 2 s to 30 s; a ban stops traffic until the app is next
  started.
- **Tests.** `src/core/watchlists/controller.test.ts` ("Try again"), `src/features/onboarding/devicePoll.test.ts`,
  `src/core/http/scheduler.test.ts` ("B5 429 gate", "B8 Halt"), `src/core/services/services.test.ts`

### 6.7 Markets

#### TV-MK-01 India today, crypto now, global next

- **Statement.** The TV charts a symbol on any exchange OpenAlgo web accepts: NSE, NFO, CDS, BSE, BFO, BCD, MCX, NCDEX,
  NSE_INDEX and BSE_INDEX, from 2.0.0.1 CRYPTO, and from 2.0.1.0 NCO, MCX_INDEX and GLOBAL_INDEX (`ALL_EXCHANGES` in
  `src/market/instruments/exchanges.ts`, kept from the phone); the chart's history, facts and socket routes refuse any
  other exchange. Crypto is served today: its market is always open, its candles bucket on the UTC hour, and a CRYPTO
  contract opens its chain on its own exchange. Global markets come next.
  **New work must not add India-only assumptions**; the ones in 0.2.1 are listed in section 8.3.
- **Source.** `src/core/realtime/marketHours.ts`, `src/market/chart/calendar.ts`, `src/market/chart/marketOpen.ts`,
  `src/dom/chart/sessions.ts`, `src/market/options/target.ts`
- **Tests.** `src/market/chart/calendar.test.ts` ("CRYPTO is round the clock in UTC"), `src/market/chart/marketOpen.test.tsx`
  ("CRYPTO is open on Saturday 11:00 and at 03:00 IST"), `src/dom/chart/liveCandles.test.ts` ("MCX 1h buckets at 23:00 ...;
  CRYPTO buckets on the UTC hour"), `src/market/options/target.test.ts`

## 7. Distribution and release

#### TV-DS-01 One build, two channels, one key

- **Statement.** Each release ships as an APK on the repository's GitHub Releases and as an Android App Bundle on Google
  Play (from 0.1.2), built by CI in the same Gradle run from the same commit and signed with the same OpenAlgo release key,
  the key that signs OpenAlgo Mobile. So the GitHub APK and the Play install update each other, and the TV stays signed
  in. The application id is `in.openalgo.tv`; Google Play offers it to Android TV and Google TV devices only. The signing
  certificate's SHA-256 is in each release's notes and is `RELEASE_CERT_SHA256` in `scripts/lib/release.mjs`.
- **Source.** `.github/workflows/ci.yml`, `.github/actions/android-build/action.yml`, `plugins/withReleaseSigning.js`,
  `scripts/lib/release.mjs`
- **Tests.** `scripts/release.test.mjs` ("the release certificate is the phone's, and the package is the TV's", "with aab "true"
  one Gradle run builds the APK and then the AAB, with the same key and ABIs")

#### TV-DS-02 Versioning

- **Statement.** The version is `package.json`'s (`app.config.ts` reads it); the version code is `android.versionCode` in
  `app.config.ts`, one more for each release and shared by the APK and the AAB: 0.1.0 was 1, 0.1.1 2, 0.1.2 3, 0.2.0 4, and
  0.2.1 is 5. CI's APK and AAB checks want what the app's config gives, never a fixed value.
- **Tests.** `test/config.test.ts`, `scripts/release.test.mjs` ("CI's APK check wants the package, version and version code the
  app's config gives")

#### TV-DS-03 CI

- **Statement.** CI runs on every push to `main` and on pull requests, in two jobs. **Checks:** lint (biome), types, unit
  tests, script tests, import boundaries, Expo dependency versions (offline), the chart runtime file against a fresh build,
  the export, the DOM export check, bundle budgets, gitleaks over the history and the bundles, a key scan of the bundles,
  and no emoji in the repository. **Android TV APK:** the WebView patch, then a release build of the APK and the App Bundle
  for `armeabi-v7a` and `arm64-v8a`, signed with the release key when the secrets are present (a fork's pull request keeps
  the debug key and its APK ends in `-debugkey.apk`), the signer verified, and the bundle checked (certificate, package,
  versions, target SDK 36, Play's TV manifest checks, both ABIs, 16 KB pages). CI has no e2e job yet.
- **Source.** `.github/workflows/ci.yml`, `.github/actions/android-build/action.yml`, `scripts/check-aab.mjs`
- **Tests.** `scripts/release.test.mjs`, `scripts/expo-check.test.mjs`, `scripts/boundaries.test.mjs`,
  `scripts/check-bundles.test.mjs`, `scripts/check-dom-export.test.mjs`, `scripts/patch-dom-webview.test.mjs`

#### TV-DS-04 Release steps (CLAUDE.md, no shortcuts)

1. A release-candidate CI run on the branch, every job green.
2. A pull request into `main` with its own CI green; merged with a merge commit.
3. `main`'s push CI all green (e2e included once it exists; releases so far shipped on CI's two jobs with the owner's OK,
   ruling M3-R6 and the later notes).
4. The APK downloaded from that run and checked with `scripts/release-check.mjs` (certificate, package `in.openalgo.tv`,
   version, a higher version code), which writes the release APK and its `.sha256`.
5. Tag `vX.Y.Z` on the merge commit, gitleaks, push the tag, publish the GitHub release with the APK and its `.sha256` (the
   APK's SHA-256 as the release body's last line), and verify the published asset's digest.
6. Google Play: the same run's App Bundle is the upload; Play refuses a version code it has had before.

Merging, tagging and releasing need the owner's OK. **Tests.** `scripts/release.test.mjs`, `scripts/release-docs.test.mjs`
(runs the tag and publish block as pasted, and the body check).

#### TV-DS-05 Install paths

- **Statement.** From the Play Store on the TV (on Google TV, from the Apps tab), or the APK with `adb` from a computer on
  the same network (`adb connect <tv-ip>:5555`, then `adb -s <tv-ip>:5555 install`), or `node scripts/install-tv.mjs <tv-ip>
  <apk>`. A TV with a debug-key CI build uninstalls it first and signs in with a new code. The app does not check for
  updates.
- **Source.** README "Install on your TV"; `scripts/install-tv.mjs`
- **Tests.** `scripts/install-tv.test.mjs`, `scripts/release-docs.test.mjs`

## 8. Known limits, out of scope and future work

### 8.1 Known limits (from `docs/releases/`)

- **Up to four charts.** A web layout with more shows its first four, and says so.
- **Drawings are shown, not made.** They come from OpenAlgo web; the TV cannot draw or edit them.
- **Custom JavaScript indicators** stay on OpenAlgo web: no device gets them.
- **Nothing goes back to OpenAlgo web.** The TV's chart changes stay on the TV; the watchlists are read-only.
- **No timed sync.** Web changes reach the TV on an app open or, for the chart setup, Sync now. A TV left open on a screen
  does not look for web changes by itself.
- **The option chain's IV and Greeks are the server's,** from its latest read; the TV does not reprice them.
- **Search is typed.** No voice search and no microphone permission.
- **The keyboard's hint.** With a keyboard that floats over the app (such as Gboard for TV), after Back hides it the hint
  still says the keyboard is up until the next arrow or OK.
- **The app does not check for updates.** New releases appear on GitHub Releases and the Play Store.
- **Made for TVs.** Not for phones or tablets; x86 TVs and Apple TV are not supported; other Android-based TVs, such as Fire
  TV, are untested; the app was checked on one TV.
- **The WebView's version is not checked** by the app.
- **A server address that moves** (a router giving the PC a new address) needs a sign-out on the TV and a sign-in at the new
  address; reserve the PC's address in the router.
- **The design's typefaces are not in the app yet;** the TV's own sans-serif and fixed-width faces stand in (0.2.0).
- **In the light theme the option chain's in-the-money shading is fainter** (1.16:1 against the other rows; 1.45:1 in dark),
  so the green and red figures on it keep 4.5:1 (0.2.0).

### 8.2 Out of scope

Orders and every account view, drawing on the TV, writing to the server, custom JavaScript indicators, replay, backtest, the
OpenScript editor, data export and snapshots, Apple TV, phones and tablets, in-app voice search.

### 8.3 Future work

- **An e2e job:** Maestro flows on an Android TV emulator driven by D-pad keys, against the phone's mock OpenAlgo server, in
  dark and light (design 11). Flows must hold at any hour and any landing (CLAUDE.md).
- **OpenAlgo Desktop sign-in,** once Desktop ships device sign-in (its version floors are to be checked then).
- **The grid cap** may rise to six only after four panes measure at or under 300 MB and the owner agrees.
- **Global markets.** The India-only assumptions in 0.2.1, to be generalised rather than added to:
  - times are shown and days counted in IST (`src/core/realtime/marketHours.ts`, the sync and Settings times, the option
    chain's day change);
  - the fixed market hours before the server's calendars arrive cover Indian exchanges and CRYPTO only, so any other
    exchange counts as closed until then;
  - numbers use Indian digit grouping (`en-IN`) and depth quantities the Indian units (K, L, Cr);
  - the default watchlist, the layout fill (NIFTY, BANKNIFTY, the CRUDEOIL front month, SENSEX), the chart's fallback pane
    (`NSE_INDEX:NIFTY`), the option chain's default (NIFTY on NFO) and the picker's index underlyings are Indian;
  - option expiry cut-offs are NFO, CDS and MCX's.
- **The design's typefaces** (0.2.0's known difference).
- **A shared package** with OpenAlgo Mobile once both apps are stable (design 10).

## 9. Glossary and version history

### 9.1 Glossary

| Term | Meaning |
|---|---|
| Active pane | The pane the focus was last on (the first before any focus); the top bar, the tools and picks act on it |
| App open | A cold start, or a return after two minutes or more away |
| ATM | At the money: the strike nearest the spot |
| ATP | Average traded price |
| Desk | The TV's own copy of its chart changes, kept per sign-in until Sync now or the end of the sign-in |
| Device sign-in | OpenAlgo's RFC 8628 device authorization: a code on the TV, approved on the web |
| Discovery | The server's `/.well-known/openalgo-device` document |
| dp, sp | Density-independent pixels and scaled pixels; the TV is laid out for 960 x 540 dp |
| Hint line | The one line at the bottom of a screen saying what the keys do there |
| Home / tunnel | A server on the home network (http allowed, faster polling) or reached through the internet (https) |
| ITM | In the money |
| Pane | One chart cell of the grid |
| PSS | Proportional set size: the memory figure `dumpsys meminfo` reports |
| Reference TV | The owner's Xiaomi MiTV-MOOQ0, Android TV 10, 32-bit ARM, 1,842 MB, on which releases were checked |
| Safe area | The 48 dp sides and 27 dp top and bottom a TV may crop |
| Sync now | The one action that replaces the TV's chart choices with the web's setup |
| TV_SCOPES | `read:market read:charts`, the only scopes the TV asks for or keeps |
| v3 | The OpenAlgo v3 design system the screens take from 0.2.0 |

### 9.2 Version history

| Version | Code | Tagged | Commit | What changed |
|---|---|---|---|---|
| 0.1.0 | 1 | 2026-12-03 | `c106001` | The first release: sign-in with a code; the chart with the web layout up to four panes, indicators and one-way sync; web watchlists as live tiles with a depth panel; the option chain; Settings |
| 0.1.1 | 2 | 2026-12-04 | `3d54e1c` | New charts follow Grid lines; Down from the top bar returns to the active pane; candles built and repaired as OpenAlgo web's `/trading` chart does (missed candles come back at once, the 30 s history check, quiet outside market hours) |
| 0.1.2 | 3 | 2026-12-08 | `d4ea62d` | 0.1.1's app on Google Play as well: CI builds and checks a signed App Bundle next to the APK |
| 0.2.0 | 4 | 2026-12-21 | `75871d4` | Every screen redrawn in the OpenAlgo v3 design: buy blue and sell orange, one accent focus ring, filled pills for the shown list and expiry, fixed-width figures; behaviour unchanged |
| 0.2.1 | 5 | 2026-12-21 | `50429e8` | One fix: candles, wicks and the last-price tag rise in green and fall in red again |

Each release installs over every earlier one with no new sign-in. The notes are in [docs/releases/](releases/).

## 10. Differences and items not confirmed

**Where the code differs from the design or a plan** (this document follows the code):

1. **Settings.** Design 5.5 lists a signed-in account row, "check for updates" against GitHub releases, and an About page with
   licences and the AGPL source link. 0.2.1's Settings has none of them (server address, OpenAlgo version, app version, theme,
   chart setup, left out, sign out); the 0.1.0 notes' Known limits say the app does not check for updates. A dormant
   `updateCheck` preference is copied from the phone in `src/core/config/prefs.ts` but nothing reads it.
2. **Hint lines on onboarding.** Design 5.0 item 2 asks for one hint line on each screen; the server, code and notice screens
   draw none (`hint=""`).
3. **The live feed address.** Design 3 says a LAN TV reaches `ws://<lan-ip>:8765`. The code uses the address discovery names
   (`websocket.url`), checked by the URL rules; `deriveWsUrl` in `src/core/config/urlRules.ts` is defined and tested but no
   production code calls it. With no usable address the TV polls.
4. **Devices.** Design 1 names Fire TV among the targets; the release notes say other Android-based TVs, such as Fire TV, are
   untested. Design 3 names a 2 GB RAM floor and WebView 120; the README and notes ask for Android TV 10 or later.
5. **Where a watchlist or option pick opens.** The Milestone 3 plan's goal opens a picked symbol "in the active pane, full
   screen"; ruling M3-R2 and the code keep the grid and focus that pane.
6. **Voice search.** Design goal 9 and owner decision 7 asked for it; both are withdrawn (ruling M2-R21) and the code has none.
7. **A sign-in the server ended** sends the TV to the server step with no message on screen: the kit can store and read a
   signed-out notice (`src/core/auth/notice.ts`, `takeSignedOutNotice`), but no screen reads it.
8. **The exchange list by server version** (`searchExchanges` in `src/market/instruments/exchanges.ts`, with its test) is
   copied from the phone and not called by the TV in 0.2.1; the TV searches whatever the server returns, and its chart
   routes accept the exchanges in `ALL_EXCHANGES`.
9. **Code copied from the phone that 0.2.1 does not use:** `deriveWsUrl` (item 3), the `updateCheck`, `hideContentAndroid`
   and `disclosureAck` preferences (item 1), the signed-out notice (item 7), `searchExchanges` (item 8), discovery's 24-hour
   cache (`createAvailabilityCache` in `src/core/auth/discovery.ts`; the TV reads discovery afresh each time) and the
   kit's post-approval token check (`check` in `src/core/auth/kit.ts`; the code screen saves an approval without it).

**Behaviour traced to code with no test of its own** (tagged `@code:` in the BDD files):

1. An approval without `read:market` is revoked at once with "This TV needs see market data, and the approval left it
   out." (`src/features/onboarding/DeviceCodeTv.tsx`).
2. A code screen gone while an approval is being saved leaves the outcome to the save: a save that then fails is revoked,
   one that succeeds is kept (`src/app/(onboarding)/device.tsx`). The tests cover the save with the screen in front and the
   poll stopping, not a screen gone during the save. (Its unmount revoke runs only for an approval whose save has not
   begun, which cannot happen: the save begins as the approval arrives.)
3. The code screen's sentence for a refused code request ("Too many sign-in requests are waiting. Try again in a few
   minutes." for `temporarily_unavailable`), and which refusals are final (`startErrorText` in
   `src/features/onboarding/copy.ts`, `startError` in `src/features/onboarding/DeviceCodeTv.tsx`).
   `src/core/auth/wire.test.ts` checks only how the server's answer is read.
4. No chart sync runs on a timer: reads come from app opens, returns to the foreground and Sync now only
   (`src/core/chartsync/controller.ts`). That every read is a `GET` is tested (`src/core/http/conditional.test.ts`).
5. The Layout menu's hint, "OK: pick · Back: close" (`src/features/chart/ChartScreen.tsx`, the hint for an open Layout
   menu); the tests check the pane menu's hint, not this one.
6. The storage, media image and `SYSTEM_ALERT_WINDOW` permissions blocked in `app.config.ts`: `test/config.test.ts` checks
   `allowBackup` and `RECORD_AUDIO` only, and CI's APK check looks for `RECORD_AUDIO` alone.

**Not confirmed from the code or a test:**

1. **17 chart types.** openalgo-charts 2.7.5's own list (`chartTypeChoices()`) holds 17, as the 0.1.0 notes and the design
   count; the tests check the named types and transforms, not the count.
2. **The minimum Android version.** The app's config sets no `minSdk`; "installs from Android 7.0" is the 0.1.0 notes', from
   Expo's default, not read from a built APK here.
3. **Token lifetimes** (15 minutes, 30 days, rotation) and the 30-day unused sign-in end are the server's policy as the design
   and notes state them; the app does not set them.
4. **Memory figures** are the design's record of one measurement on the reference TV (2 Dec 2026, Milestone 3 builds); 0.2.0
   and 0.2.1 were not measured again in the notes.
5. **Exactly 113 built-in indicators** is asserted by `src/dom/chart/chart.test.ts`; how they are grouped in Add indicator
   follows the library's groups and was not listed here.
