# PRD 6.1 to 6.4 and 6.6: TV-UX-01 to TV-UX-05, TV-RD-01 and TV-RD-02, TV-CO-01 and TV-CO-02, TV-PF-01 to TV-PF-04, TV-RL-01 to TV-RL-03
Feature: Remote-first, readable from the sofa, light on the TV
  So that anyone in the room can use the app on a modest TV
  As a trader, or anyone holding the remote
  I find every screen reachable, readable and steady

  @TV-UX-01 @unit:src/features/chart/remote.test.ts @unit:src/features/chart/screen.test.tsx @unit:src/features/watchlist/watchlist.test.tsx @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: The arrows, OK and Back reach everything
    Given any screen of the app
    Then every control can be reached and used with the arrows, OK and Back alone
    And Menu, Play/Pause and the channel keys are shortcuts only

  @TV-UX-01 @manual
  Scenario: The first-time walk with the remote alone
    Given the reference TV
    When a first-time user signs in, opens a chart, a watchlist and the option chain, and returns
    Then no step needed a long press or a hidden key

  @TV-UX-02 @unit:src/ui/tv/Focusable.test.tsx @unit:src/ui/tv/TvButton.test.tsx @unit:src/ui/focusRing.test.ts
  Scenario: One focus ring everywhere
    When any control has the focus
    Then it shows the 3 dp accent ring
    And it grows to 1.05 over 150 ms

  @TV-UX-02 @unit:src/ui/tv/TvButton.test.tsx
  Scenario: A disabled control is dimmed and skipped
    Given a control is disabled
    Then it is dimmed
    And the focus engine skips it

  @TV-UX-03 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Every panel has exactly one preferred focus
    When any panel of the pane menu opens
    Then exactly one view in it is the preferred focus

  @TV-UX-04 @unit:src/ui/tv/TvHint.test.tsx @unit:src/features/watchlist/model.test.ts @unit:src/features/chart/copy.test.ts
  Scenario: One hint line in words
    Given a signed-in screen
    Then one hint line at the bottom says what the keys do where the focus is
    And it names keys in words, never glyphs or emoji
    And each key is bold in the text colour, each action in the secondary colour

  @TV-UX-05 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: The pane menu is short
    When the pane menu opens
    Then it lists at most seven items, with Symbol focused

  @TV-RD-01 @unit:src/ui/tv/Screen.test.tsx @unit:src/ui/tv/TvFrame.test.tsx @unit:src/features/watchlist/layout.test.ts @unit:src/features/optionchain/layout.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: Every screen sits inside the TV safe area
    Given a 960 x 540 dp screen
    Then every screen lies inside 48 dp at the sides and 27 dp at the top and bottom
    And its fullest state fits the 864 x 486 dp content box

  @TV-RD-02 @unit:src/features/watchlist/layout.test.ts @unit:src/features/optionchain/layout.test.ts @unit:src/features/onboarding/deviceLook.test.tsx
  Scenario: Text is at least the caption size
    Then no text on the watchlist or the option chain is below 16 sp
    And the sign-in code is 44 sp

  @TV-RD-02 @manual
  Scenario: Reading the screens from 3 m
    Given the reference TV seen from about 3 m
    Then the prices, the hint line and the focused control can be read

  @TV-CO-01 @unit:src/ui/tv/TvButton.test.tsx @unit:src/features/watchlist/ListTabs.look.test.tsx @unit:src/features/optionchain/optionchain.test.tsx @unit:src/ui/tv/TvTextField.test.tsx
  Scenario Outline: Contrast holds in both themes
    Given the <theme> theme
    Then text is at least 4.5:1 against what is drawn behind it
    And a control's edge at rest and its focus ring are at least 3:1 apart

    Examples:
      | theme |
      | dark  |
      | light |

  @TV-CO-02 @unit:src/ui/v3-tokens.test.ts @unit:src/ui/theme.test.tsx @unit:src/dom/chart/chart.test.ts @unit:src/features/watchlist/watchlist.test.tsx
  Scenario Outline: A colour means one thing
    Given <thing> is shown
    Then it is drawn in <colour>

    Examples:
      | thing                         | colour         |
      | a buy direction or bid bar    | the buy blue   |
      | a sell direction or ask bar   | the sell orange |
      | a rise in price               | the profit green |
      | a fall in price               | the loss red   |

  @TV-PF-01 @unit:src/core/chartsync/projectGrid.test.ts
  Scenario: The chart holds at most four live panes
    Given a web layout with more than four charts
    Then the TV builds at most four panes

  @TV-PF-01 @manual @script:scripts/tv-check.test.mjs
  Scenario: Four panes stay under the memory limit on the reference TV
    Given the reference TV, 32-bit ARM with 1,842 MB of memory
    When the 4-pane chart is used and soaked for 30 minutes
    Then app plus renderer memory, read with "tv-check.mjs mem", stays at or under 420 MB
    And no renderer is lost and no low-memory kill happens

  @TV-PF-02 @unit:src/dom/chart/grid.test.ts @unit:src/ui/tv/WindowedRows.test.tsx @unit:src/features/watchlist/watchlist.test.tsx @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: Nothing runs that is not shown
    Then hidden panes hold no live subscription and poll nothing
    And the watchlist and the option chain mount only the rows on screen and one either side
    And only the mounted rows hold live quotes

  @TV-PF-03 @unit:src/core/realtime/useLive.test.tsx @unit:src/core/realtime/tickStore.test.ts @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: Live values commit at most every 250 ms
    When many ticks arrive for symbols on screen
    Then each screen commits live values at most once per 250 ms window
    And moving the focus renders no tile or strike row

  @TV-PF-04 @script:scripts/check-bundles.test.mjs @script:scripts/check-dom-export.test.mjs
  Scenario: The bundles stay within their budgets
    When CI exports the app
    Then the Android bundle, the chart page and the chart runtime have each grown at most 5% over the committed baseline
    And none is over its limit
    And the export holds exactly one DOM page

  @TV-RL-01 @unit:src/features/onboarding/screens.test.tsx @unit:src/features/chart/screen.test.tsx @unit:src/features/watchlist/watchlist.test.tsx @unit:src/features/optionchain/optionchain.test.tsx @unit:test/appRoutes.test.tsx
  Scenario: Every problem is one sentence and one way on
    When a screen cannot get what it needs
    Then it says so in one sentence
    And it offers one button to go on, or keeps trying by itself
    And loading shows the screen's layout, never an endless spinner

  @TV-RL-02 @unit:src/core/realtime/wsClient.test.ts @unit:src/features/chart/screen.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario: The TV recovers without the trader
    When the network or the server comes back
    Then the feed reconnects
    And panes in trouble reload once
    And missed candles are filled

  @TV-RL-03 @unit:src/core/watchlists/controller.test.ts @unit:src/features/onboarding/devicePoll.test.ts @unit:src/core/http/scheduler.test.ts
  Scenario: Rate limits are respected
    When the server answers 429 or slow_down
    Then the web watchlists wait out the Retry-After before asking again
    And the device poll waits 5 s longer on slow_down and twice as long on a 429
    And any other read of that endpoint waits behind a gate that grows from 2 s to 30 s
