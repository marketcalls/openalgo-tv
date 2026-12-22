# PRD 5.9: TV-WL-01 to TV-WL-09
Feature: Watchlist tiles and market depth
  So that the trader sees their web watchlists live on the big screen
  As a trader with the TV remote
  I move across live tiles, see the focused symbol's depth, and open any symbol's chart

  Background:
    Given the TV is signed in
    And the trader has watchlists on OpenAlgo web

  @TV-WL-01 @unit:test/appRoutes.test.tsx @unit:src/features/chart/screen.test.tsx @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: The watchlist opens over the chart and Back returns to it
    Given the focus is on Watchlist in the chart's bottom row
    When the trader presses OK
    Then the watchlist opens over the chart
    When the trader presses Back
    Then the chart is in front with the focus on Watchlist

  @TV-WL-02 @unit:src/features/watchlist/watchlist.test.tsx @unit:src/core/watchlists/controller.test.ts
  Scenario: The web's lists are tabs in the web's order
    Given the server runs OpenAlgo 2.0.3.9 or later and the TV was signed in with "read:market read:charts"
    When the watchlist opens
    Then each web watchlist is a tab, in the web's order
    And the shown list is a filled pill
    And the line under the tabs reads "from OpenAlgo web"

  @TV-WL-02 @unit:src/core/watchlists/schemas.test.ts @unit:src/core/watchlists/contract.test.tsx
  Scenario: The lists are bounded
    Then at most 50 lists of at most 250 symbols each are shown
    And a repeated symbol in a list is shown once

  @TV-WL-02 @unit:src/features/watchlist/model.test.ts @unit:src/features/watchlist/watchlist.test.tsx
  Scenario Outline: The line under the tabs says where the lists came from
    Given <case>
    Then the line under the tabs reads "<line>"

    Examples:
      | case                                                            | line                                                                 |
      | the server has no web watchlists route                          | Update OpenAlgo to 2.0.3.9 to see your web watchlists                |
      | the TV was signed in without Charts, on a server with the route | Sign this TV in again with Charts ticked to see your web watchlists  |
      | the first read fails with no copy on the TV                     | Could not fetch your web watchlists: showing the default list        |
      | a refresh fails with a copy on the TV                           | Could not refresh your web watchlists: showing the last ones fetched |

  @TV-WL-02 @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: A failed read offers Try again
    Given the line under the tabs says the lists could not be fetched or refreshed
    Then Try again sits at the right end of the tabs row
    When the trader selects Try again
    Then the lists are read again

  @TV-WL-03 @unit:src/core/watchlists/contract.test.tsx @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: A server without web watchlists shows the default list
    Given the server runs OpenAlgo 2.0.3.8
    When the watchlist opens
    Then one tab reads "Default list"
    And it holds NIFTY, BANKNIFTY, SENSEX, RELIANCE, HDFCBANK, INFY, TCS, ICICIBANK and SBIN

  @TV-WL-04 @unit:src/core/watchlists/controller.test.ts
  Scenario Outline: What a read's answer does to the TV's copy
    When the lists read is answered <answer>
    Then the TV's copy is <copy>

    Examples:
      | answer                         | copy     |
      | 404                            | deleted  |
      | 403                            | deleted  |
      | 429                            | kept     |
      | 5xx                            | kept     |
      | with no answer                 | kept     |

  @TV-WL-04 @unit:src/core/watchlists/controller.test.ts
  Scenario: A 429 holds every read for its Retry-After
    When the lists read is answered 429 with no Retry-After
    Then no read goes for 60 s, Try again and app opens included
    And a longer Retry-After is held for at most 600 s

  @TV-WL-04 @unit:src/core/watchlists/controller.test.ts
  Scenario: A copy made under another sign-in is never shown
    Given the TV holds a copy of the lists fetched under an earlier sign-in
    When the watchlist opens
    Then the copy is deleted and not shown

  @TV-WL-05 @unit:src/features/watchlist/watchlist.test.tsx @unit:src/features/watchlist/model.test.ts @unit:src/features/watchlist/layout.test.ts
  Scenario: Tiles show live prices three across
    When a list is shown
    Then its symbols are tiles in three columns, three rows on screen
    And each tile shows the symbol in bold, its detail, the live price, the change with its percentage and the day's range bar
    And a tile with no quote reads "--"

  @TV-WL-05 @unit:src/features/watchlist/seed.test.tsx @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: Tiles have a price before the first tick
    When rows of tiles mount
    Then one batched multiquotes read seeds them
    And a newer tick replaces a seeded value

  @TV-WL-05 @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: Tiles render only when their own values change
    When 20 ticks for one symbol arrive in 1,000 ms
    Then that tile renders at most once per 250 ms window
    And moving the focus across tiles renders none of them

  @TV-WL-06 @unit:src/features/watchlist/watchlist.test.tsx @unit:src/ui/tv/useRested.test.tsx
  Scenario: The depth panel follows the focus once it rests
    Given the focus is on a tile
    When the focus rests there for 300 ms
    Then the depth panel shows that symbol's 5 bid and 5 ask levels
    And it shows the total buy and sell quantities, Open, High, Low, Prev close, Volume and ATP

  @TV-WL-06 @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: A missing depth tick is filled by one read
    Given the live feed is on
    When no priced depth tick arrives within 2,000 ms
    Then the panel makes one REST depth read

  @TV-WL-06 @unit:src/features/watchlist/watchlist.test.tsx @unit:src/features/watchlist/depth.test.ts
  Scenario Outline: The depth panel says one sentence when depth is not there
    Given the focused tile is <case>
    Then the panel reads "<sentence>"

    Examples:
      | case                                           | sentence                                     |
      | an index                                       | Indices have no market depth                 |
      | a symbol whose market is closed                | Market closed                                |
      | a symbol the user's broker sends no depth for  | Your broker sends no depth for this symbol   |
      | a symbol whose depth read failed               | Market depth could not be read               |

  @TV-WL-06 @unit:src/features/watchlist/depth.test.ts
  Scenario Outline: Depth quantities read in Indian units
    Given a depth quantity of <quantity>
    Then it reads "<label>"

    Examples:
      | quantity     | label |
      | 999          | 999   |
      | 1,234        | 1.2K  |
      | 45,600       | 46K   |
      | 1,23,456     | 1.2L  |
      | 1,50,00,000  | 1.5Cr |
      | 99 crore or more | 99Cr |

  @TV-WL-06 @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: The panel guides the trader when no tile is focused
    Given the focus is on the list tabs
    Then the depth panel reads "Move to a symbol to see its market depth"

  @TV-WL-07 @unit:src/features/watchlist/watchlist.test.tsx @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/pick.test.ts
  Scenario: OK on a tile opens its chart in the active pane
    Given the focus is on the RELIANCE tile
    When the trader presses OK
    Then the chart is in front with RELIANCE in the active pane
    And the grid stays as it was
    And the focus is on that pane

  @TV-WL-08 @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: The watchlist keeps the screen awake
    Given the watchlist is in front
    Then the screen is kept awake under the tag "openalgo-tv-watchlist"

  @TV-WL-09 @unit:src/features/watchlist/watchlist.test.tsx
  Scenario: The focus survives a refresh
    Given the focus is on a tile
    When the lists are refreshed and the tile's symbol is still listed
    Then the focus stays on that tile
    When a refresh drops the tile's symbol
    Then the focus goes to the first tile

  @TV-WL-01 @TV-WL-06 @unit:src/features/watchlist/watchlist.test.tsx
  Scenario Outline: The remote on the watchlist
    Given the focus is on <place>
    When the trader presses <key>
    Then <result>

    Examples:
      | place                 | key   | result                                                     |
      | a tile in the top row | Up    | the shown list's tab has the focus                         |
      | a tile                | Menu  | the shown list's tab has the focus                         |
      | a list tab            | OK    | its list shows at once and its first tile has the focus    |
      | a list tab            | Right | the next tab has the focus and its list shows after 300 ms |
      | a tile                | Back  | the chart is in front                                      |
