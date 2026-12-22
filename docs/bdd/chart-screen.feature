# PRD 5.3: TV-CH-01 to TV-CH-17
Feature: The chart screen
  So that the trader's OpenAlgo charts are on the big screen
  As a trader with the TV remote
  I move between panes, enter one to scroll and zoom, and reach every tool from the remote

  Background:
    Given the TV is signed in to an OpenAlgo server
    And the chart is in front and ready

  @TV-CH-01 @unit:test/appRoutes.test.tsx
  Scenario: A signed-in TV opens to the chart
    When the app starts
    Then the chart is the first screen
    And there is no home screen before it

  @TV-CH-01 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/remote.test.ts
  Scenario: Back in the grid leaves the app and never signs out
    Given the focus is on a pane in the grid
    And no pane is full screen
    When the trader presses Back
    Then the chart does not take the key
    And Android leaves the app
    And the TV stays signed in

  @TV-CH-02 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/PaneOverlay.test.tsx @unit:src/features/chart/overlay.test.ts @script:scripts/patch-dom-webview.test.mjs
  Scenario: Each cell has a focusable overlay and the page itself never takes the focus
    Given the page reports four cells
    Then four overlays lie on the scaled cell rectangles
    And the active pane's overlay is the preferred focus
    And the chart's WebView is never focusable

  @TV-CH-02 @unit:src/features/chart/screen.test.tsx
  Scenario: Focusing a pane makes it the active pane
    When the trader moves the focus to another pane
    Then that pane becomes the active pane on the page
    And its overlay shows the 3 dp accent ring

  @TV-CH-02 @unit:src/features/chart/screen.test.tsx
  Scenario: The page's late answer never pulls the focus away
    Given the focus is in the top bar
    When the page reports its active pane
    Then the focus stays in the top bar

  @TV-CH-03 @unit:src/features/chart/remote.test.ts @unit:src/features/chart/screen.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario Outline: Inside a pane the arrows scroll and zoom
    Given the trader pressed OK on a pane to enter it
    When the trader presses <key>
    Then the pane <result>

    Examples:
      | key   | result                                                               |
      | Left  | scrolls back in time by 20% of the visible span, at least one bar   |
      | Right | scrolls forward in time by 20% of the visible span, at least one bar |
      | Up    | zooms in by 1.25 about the right edge                                |
      | Down  | zooms out by 1.25 about the right edge                               |
      | OK    | opens the pane menu                                                  |
      | Menu  | opens the pane menu                                                  |
      | Back  | is left for the grid, with the focus still on it                     |

  @TV-CH-03 @unit:src/dom/chart/navigate.test.ts
  Scenario: Zoom stays between 20 and 10,000 bars
    Given the trader is inside a pane
    When the trader zooms in or out repeatedly
    Then the pane never shows fewer than 20 or more than 10,000 bars

  @TV-CH-03 @unit:src/dom/chart/grid.test.ts
  Scenario: Scrolling near the oldest bar loads older history once
    Given the trader is inside a pane
    When three quick scrolls go past the oldest bar
    Then the pane asks for one older page of history

  @TV-CH-03 @unit:src/features/chart/remote.test.ts
  Scenario: Each key down is one step
    Given the trader is inside a pane
    When five Left key-downs arrive
    Then the pane scrolls five times
    And key ups do nothing

  @TV-CH-03 @unit:src/features/chart/PaneOverlay.test.tsx
  Scenario: An entered pane shows a thicker ring
    When the trader enters a pane
    Then its overlay shows a 6 dp accent ring

  @TV-CH-04 @unit:src/features/chart/remote.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: Play/Pause makes the focused pane full screen and back
    Given the focus is on a pane in the grid
    When the trader presses Play/Pause
    Then that pane is full screen
    When the trader presses Play/Pause again
    Then the grid is back

  @TV-CH-04 @unit:src/features/chart/remote.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: Back restores a full-screen pane one step at a time
    Given the trader is inside a full-screen pane
    And the hint line ends "Back: done"
    When the trader presses Back
    Then the trader is out of the pane and it stays full screen
    And the hint line ends "Back: all panes"
    When the trader presses Back again
    Then all panes show again

  @TV-CH-04 @unit:src/dom/chart/grid.test.ts
  Scenario: Panes hidden behind a full-screen pane do no work
    When a pane is made full screen
    Then the hidden panes give up their live subscriptions and stop their polls
    And restoring the grid refreshes each of them once

  @TV-CH-05 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/TopBar.test.tsx
  Scenario: The top bar shows what the active pane shows
    Given the active pane shows NIFTY on 5m as Candles
    Then the top bar reads NIFTY, 5m and Candles, then Indicators, Layout and Settings
    When the active pane changes
    Then the top bar follows it

  @TV-CH-05 @unit:src/features/chart/copy.test.ts
  Scenario Outline: Long symbols are shortened for the top bar
    Given the active pane shows <symbol>
    Then the top bar's symbol reads <label>

    Examples:
      | symbol                                 | label                                           |
      | an NFO option on NIFTY, 26000 CE, 2 Dec | NIFTY 26000 CE 2 Dec                           |
      | another symbol over 16 characters      | its first characters with an ellipsis           |

  @TV-CH-05 @unit:src/features/chart/screen.test.tsx
  Scenario: Down or Back from any top bar button goes to the active pane
    Given the focus is on a top bar button above a pane that is not the active pane
    When the trader presses Down
    Then the focus goes to the active pane, not the pane under the button

  @TV-CH-05 @unit:src/features/chart/screen.test.tsx
  Scenario: While the chart loads the value buttons are skipped
    Given the chart is still loading
    Then the symbol, interval, chart type and Indicators buttons are dimmed and skipped by the focus
    And Layout and Settings work

  @TV-CH-06 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/SyncNote.test.tsx
  Scenario: Down from the top bar stops on the line's button first
    Given the line under the top bar shows a Reload or a Sync now button
    And the focus is in the top bar
    When the trader presses Down
    Then the focus goes to that button
    When the trader presses Down again
    Then the focus goes to the active pane

  @TV-CH-06 @unit:src/features/chart/screen.test.tsx
  Scenario: The line lies over the chart
    When the line under the top bar comes or goes
    Then the chart does not change size

  @TV-CH-07 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/ChartToolbar.test.tsx
  Scenario: The bottom row is reached from a bottom-row pane
    Given the focus is on a pane in the bottom row of the grid
    When the trader presses Down
    Then the focus goes to Watchlist in the bottom row
    And Left and Right move through Watchlist, Option chain, Zoom in, Zoom out, Reset view and Grid lines
    When the trader presses Up
    Then the focus returns to the pane it came from

  @TV-CH-07 @unit:src/dom/chart/grid.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: Reset view returns the active pane to its first view
    Given the trader scrolled and zoomed the active pane
    When the trader selects Reset view
    Then the pane shows the latest 120 bars with a 4-bar pad and the price scale on auto

  @TV-CH-07 @unit:src/features/chart/screen.test.tsx
  Scenario: Until the chart is ready the tools do nothing
    Given the chart is still loading
    Then Zoom in, Zoom out, Reset view and Grid lines are dimmed and do nothing
    And Watchlist and Option chain work

  @TV-CH-08 @unit:src/features/chart/screen.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario Outline: Grid lines says what the chart shows
    Given <state>
    Then the bottom row's button reads "<label>"

    Examples:
      | state                                                    | label           |
      | the trader turned grid lines on                          | Grid lines: On  |
      | the trader turned grid lines off                         | Grid lines: Off |
      | no TV choice is made and the chart has not loaded        | Grid lines      |

  @TV-CH-08 @unit:src/dom/chart/grid.test.ts
  Scenario: Grid lines switches every pane at once and new panes follow
    When the trader selects Grid lines
    Then every pane's grid lines switch
    And every pane built later draws the same choice before its first paint

  @TV-CH-09 @unit:src/features/chart/screen.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario Outline: A pane in trouble says so with Reload
    Given the active pane <problem>
    Then the line under the top bar reads "<sentence>"
    And it offers Reload

    Examples:
      | problem                                   | sentence                            |
      | could not load its history                | Could not load NIFTY 5m             |
      | failed a refresh during the session       | NIFTY 5m may be out of date         |
      | has no candles                            | No candles for NIFTY 5m yet         |

  @TV-CH-09 @unit:src/features/chart/screen.test.tsx
  Scenario: Panes in trouble reload once when OpenAlgo is back
    Given a pane failed while OpenAlgo could not be reached
    When OpenAlgo can be reached again
    Then that pane reloads once by itself

  @TV-CH-10 @unit:src/features/chart/screen.test.tsx
  Scenario: A page that does not load in 45 s offers Reload
    When the chart page is not ready within 45 s
    Then the screen reads "The chart didn't load."
    And Reload has the focus

  @TV-CH-10 @unit:src/features/chart/screen.test.tsx
  Scenario: A lost renderer is rebuilt with the TV's changes
    When the OS kills the chart's renderer
    Then the chart is built again at once with the TV's changes
    When the renderer is lost again within 60 s
    Then the screen reads "The chart was closed to free memory." with Reload

  @TV-CH-11 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/paneMenu.test.tsx
  Scenario: A change the page refuses is said for 4 s
    When the trader picks an interval the page cannot apply
    Then "Could not change the interval" shows over the chart's bottom edge for 4 s
    And it never takes the focus

  @TV-CH-12 @unit:src/ui/tv/focusAsk.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: Back to the chart lands where it left
    Given the trader opened the watchlist from the bottom row's Watchlist
    When the trader presses Back on the watchlist with no pick
    Then the chart is in front
    And Watchlist has the focus

  @TV-CH-12 @unit:src/ui/tv/focusAsk.test.ts
  Scenario: The asked place gets 1.5 s to take the focus
    Given the chart asks a place for the focus
    And the place does not report it
    Then the chart asks again every 100 ms for up to 1.5 s
    And then it asks the active pane's overlay

  @TV-CH-13 @unit:src/features/chart/screen.test.tsx
  Scenario Outline: A double press opens one screen
    When the trader presses <button> twice within 1,000 ms
    Then <screen> opens once

    Examples:
      | button                 | screen             |
      | the top bar's symbol   | the symbol search  |
      | Watchlist              | the watchlist      |
      | Settings               | Settings           |

  @TV-CH-14 @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/gateway.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario Outline: A hidden chart does no work
    When <cover> is in front of the chart
    Then every pane is switched off, with no live subscription and no history polls
    And when the chart is in front again each pane refreshes once

    Examples:
      | cover             |
      | Settings          |
      | the watchlist     |
      | the option chain  |

  @TV-CH-15 @unit:src/features/chart/keepAwake.test.tsx @unit:src/features/chart/screen.test.tsx
  Scenario: The screen stays awake over the chart
    Given the chart is in front and the app is active
    Then the screen is kept awake under the tag "openalgo-tv-chart"

  @TV-CH-15 @unit:src/features/chart/keepAwake.test.tsx @unit:src/features/chart/screen.test.tsx
  Scenario Outline: The screensaver may run when the chart is not watched
    When <state>
    Then the chart's keep-awake is released

    Examples:
      | state                                     |
      | Settings covers the chart                 |
      | the app goes to the background            |
      | the chart cannot be shown                 |

  @TV-CH-16 @unit:src/dom/chart/paneFit.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario: A study pane folds before it becomes too small to read
    Given a 2 x 2 cell with a price pane and an RSI pane
    When the cell cannot give RSI its least plot of 110 px and the price pane half the height
    Then the study pane farthest from the price pane folds to a one-line strip

  @TV-CH-16 @unit:src/dom/chart/statusFit.test.ts
  Scenario: The info line leaves out whole items, never cuts one
    Given a pane's info line has less room than its items need
    Then whole items are left out from its least useful end
    And the symbol, the interval and the close always stay

  @TV-CH-17 @unit:src/dom/chart/countdown.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario: The bar countdown shows only in session
    Given the web turned the bar-close countdown on
    When the pane's market is closed
    Then the countdown is off
    When the market is in session
    Then the countdown shows
