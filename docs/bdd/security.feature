# PRD 6.5: TV-SE-01 to TV-SE-07
Feature: Charting only, and no secret leaves its place
  So that a TV in a shared living room can never trade or leak a credential
  As a trader
  I rely on the TV to read market data and charts only, and to keep its token in the Keystore

  @TV-SE-01 @unit:src/core/auth/tv.test.ts @unit:src/core/auth/scopes.test.ts
  Scenario: The TV asks for and keeps only charting scopes
    When the TV signs in or refreshes its token
    Then it holds "read:market" and "read:charts" at most
    And an account read or an order write is refused before it is sent

  @TV-SE-02 @unit:src/core/auth/tokenStore.test.ts @unit:src/core/credentials/bindings.test.ts
  Scenario: Tokens are one secure item, written before their marker
    When a sign-in is saved
    Then the tokens are one secure-store item for the profile
    And the marker is written after it
    And clearing deletes the marker first, then the tokens

  @TV-SE-02 @unit:src/core/log/logger.test.ts @unit:src/core/watchlists/controller.test.ts @unit:src/core/credentials/status.test.ts @unit:src/features/chart/tvDesk.test.ts
  Scenario: Tokens never reach a log or a stored copy
    When the app logs, or keeps a copy of chart setup or watchlists
    Then no token is in it

  @TV-SE-02 @unit:test/config.test.ts @code:app.config.ts
  Scenario: Nothing is backed up and no risky permission is held
    Then the app's config sets allowBackup to false
    And it blocks RECORD_AUDIO, storage and media image access and SYSTEM_ALERT_WINDOW

  @TV-SE-03 @unit:src/dom/web/web.test.ts @unit:src/dom/bridge/domHost.test.tsx @unit:src/features/chart/screen.test.tsx @script:scripts/patch-dom-webview.test.mjs @script:scripts/check-dom-export.test.mjs
  Scenario: The chart page holds no secret and cannot leave its bundle
    Given the chart's WebView
    Then it runs under a policy with no eval, no blob: scripts and no workers
    And navigations off the bundle are cancelled and links are refused
    And it never takes the D-pad focus
    And it holds no token, no server address and no socket

  @TV-SE-03 @script:scripts/boundaries.test.mjs
  Scenario: The page's code cannot import sign-in or chart sync
    Then WebView content cannot import core/auth or core/chartsync, directly or not

  @TV-SE-04 @script:scripts/no-orders.test.mjs @unit:src/features/watchlist/watchlist.test.tsx @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: No order can be placed
    Then no order call exists in the chart page, the chart, the watchlist, the option chain, chart sync, live data or market code
    And no focusable element names Buy, Sell or an order

  @TV-SE-05 @script:scripts/no-voice-input.test.mjs @unit:test/config.test.ts
  Scenario: The app never records
    Then no app code starts voice input
    And the APK asks for no microphone permission

  @TV-SE-06 @script:scripts/check-bundle-keys.test.mjs @script:scripts/tv-check.test.mjs
  Scenario: Builds and logs are scanned for secrets
    When CI exports the bundles
    Then a key-shaped value in them fails the check
    When a logcat dump from the TV is scanned
    Then a refresh token, a Bearer credential or a 64-hex run is reported by line number only

  @TV-SE-07 @unit:src/core/auth/session.test.ts @manual
  Scenario: A lost TV is signed out from the web
    Given the trader lost the TV
    When the trader signs it out on OpenAlgo web's Connected devices page
    Then the TV's sign-in ends on the server
    And at its next token refresh the TV deletes its tokens and goes to the server step
