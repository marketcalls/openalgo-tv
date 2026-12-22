# PRD 5.10: TV-SR-01 to TV-SR-06
Feature: Symbol search
  So that any pane can show any instrument the server lists
  As a trader with the TV remote
  I type a symbol with the TV keyboard, or pick one from my watchlist, and it opens in the pane

  Background:
    Given the TV is signed in and the chart is ready

  @TV-SR-01 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/search.test.tsx
  Scenario: The top bar's symbol opens the search for the active pane
    Given the focus is on the top bar's symbol
    When the trader presses OK
    Then the symbol search opens for the active pane
    And the field has the first focus with the keyboard down

  @TV-SR-01 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: The pane menu's Symbol opens the search for that pane
    Given the pane menu is open on a pane
    When the trader selects Symbol
    Then the symbol search opens for that pane

  @TV-SR-02 @unit:src/features/chart/search.test.tsx @unit:src/market/instruments/useSymbolSearch.test.tsx
  Scenario: Typing searches after a pause
    Given the search is open
    When the trader types "RELIANCE"
    Then OpenAlgo's search is asked 400 ms after the last key, the search before it aborted
    And at most 50 rows show as "symbol · exchange · name"

  @TV-SR-02 @unit:src/features/chart/search.test.tsx
  Scenario: Words that find nothing say so
    When the trader types words no symbol matches
    Then the search reads "No symbols match" followed by the words
    And the hint reads "OK: type · Back: return to chart"

  @TV-SR-02 @unit:src/features/chart/search.test.tsx
  Scenario: A failed search offers Retry
    When a search fails
    Then its sentence shows with Retry
    When the trader selects Retry and rows are found
    Then the focus goes to the first row

  @TV-SR-02 @unit:src/features/chart/search.test.tsx
  Scenario: A search never picks for the trader
    When the trader types a symbol exactly
    Then it is a row like any other
    And nothing opens until the trader presses OK on it

  @TV-SR-03 @unit:src/features/chart/search.test.tsx
  Scenario: Before typing, the shown watchlist is offered
    Given the trader's shown watchlist is "Banks"
    When the search opens with nothing typed
    Then it lists that list's first 50 symbols under "From your watchlist: Banks"
    And the hint reads "OK: type · Down: your watchlist"
    When the trader types
    Then the search's rows replace them
    When the trader clears the field
    Then the watchlist's rows are back

  @TV-SR-04 @unit:src/features/chart/search.test.tsx @unit:src/features/chart/screen.test.tsx
  Scenario: A pick goes into the pane
    Given the search is open for a pane
    When the trader presses OK on the row for RELIANCE on NSE
    Then the chart is in front with RELIANCE in that pane
    And the grid stays as it was
    And the focus is on that pane

  @TV-SR-04 @unit:src/features/chart/screen.test.tsx
  Scenario: Back with no pick returns the focus to where the search opened from
    Given the search was opened from the top bar's symbol
    When the trader presses Back with the keyboard down
    Then the chart is in front
    And the top bar's symbol has the focus

  @TV-SR-05 @unit:src/features/chart/search.test.tsx @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/remote.test.ts @unit:test/config.test.ts @script:scripts/no-voice-input.test.mjs
  Scenario: Search is typed only
    When the search is open
    Then there is no microphone button
    And the search says nothing about speaking
    And the app holds no microphone permission
    And the remote's search and microphone keys do nothing on the chart

  @TV-SR-06 @unit:src/features/chart/search.test.tsx @unit:src/ui/tv/TvTextField.test.tsx
  Scenario: The keyboard hint stays true on a keyboard that tells the app nothing
    Given the TV keyboard is up over the field
    And the hint reads "Done: search · Back: hide the keyboard then return to chart"
    When the trader presses Back and the keyboard goes without telling the app
    Then the hint still reads "Done: search · Back: hide the keyboard then return to chart"
    And the next Back returns to the chart

  @TV-SR-05 @manual
  Scenario: The remote's microphone key belongs to the TV
    Given the chart on the reference TV
    When the trader presses the remote's microphone key
    Then the TV's own Assistant answers, not the app
