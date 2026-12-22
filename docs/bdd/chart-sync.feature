# PRD 5.8: TV-SY-01 to TV-SY-07
Feature: Chart sync from OpenAlgo web
  So that the TV opens on the charts the trader already set up
  As a trader
  I set up charts on OpenAlgo web /trading, and the TV reads them one way

  Background:
    Given the TV is signed in with "read:market read:charts"
    And the server's discovery offers chart sync

  @TV-SY-01 @unit:src/core/chartsync/controller.test.ts @unit:src/core/services/services.test.ts
  Scenario Outline: The web's setup is read on every app open
    Given the TV <when>
    Then chart sync <action>

    Examples:
      | when                                          | action                                   |
      | starts cold                                   | reads the web's setup and applies it     |
      | returns to the front after 120 s away         | reads the web's setup and applies it     |
      | returns to the front after 119 s away         | reads it again but applies nothing new   |

  @TV-SY-01 @unit:src/core/http/conditional.test.ts @code:src/core/chartsync/controller.ts
  Scenario: Nothing is written back and nothing is timed
    Given the TV is open on the chart
    Then every request chart sync sends is a GET, so the TV never writes the chart setup to the server
    And no sync runs on a timer

  @TV-SY-01 @unit:src/core/chartsync/controller.test.ts
  Scenario: An unchanged setup costs one conditional read
    Given the TV has a copy of the web's setup with its ETag
    When the web's setup has not changed
    Then the server answers 304
    And the TV keeps its copy

  @TV-SY-01 @unit:src/core/chartsync/controller.test.ts
  Scenario: A slow server does not hold the chart back
    When an app open's read has not answered within 3 s
    Then the chart opens on the copy the TV has

  @TV-SY-02 @unit:src/core/chartsync/projectGrid.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario: The web's panes come with everything on them
    Given the web layout has panes with symbols, intervals, chart types, studies and drawings
    When the TV builds the chart
    Then each pane shows its symbol, interval, chart type and studies with their settings
    And the chart settings and interval favourites apply
    And each pane's drawings show, read-only

  @TV-SY-03 @unit:src/features/chart/tvDesk.test.ts @unit:src/features/chart/screen.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario: The TV keeps its own changes across app opens
    Given the trader changed a pane's interval on the TV
    When the app is opened again
    Then the pane keeps the interval the trader chose

  @TV-SY-03 @unit:src/features/chart/paneMenu.test.tsx
  Scenario Outline: Only chart choices count as TV changes
    When the trader <action>
    Then it <verdict> a TV change

    Examples:
      | action                      | verdict |
      | adds a study                | is      |
      | selects Reset view          | is not  |
      | makes a pane full screen    | is not  |

  @TV-SY-03 @unit:src/features/chart/tvDesk.test.ts
  Scenario: A desk made under another sign-in is deleted
    Given the TV holds a desk made under an earlier sign-in
    When the desk is read under the current sign-in
    Then the desk is deleted and not used

  @TV-SY-04 @unit:src/features/chart/tvDesk.test.ts @unit:src/features/chart/screen.test.tsx @unit:src/core/chartsync/controller.test.ts
  Scenario: Sync now replaces the TV's changes with the web's setup
    Given the trader changed charts on the TV
    When the trader selects Sync now
    Then the TV's changes and picked layout are let go
    And the chart is built from the web's setup

  @TV-SY-04 @unit:src/features/chart/tvDesk.test.ts
  Scenario Outline: Sync now with nothing to build from keeps the TV's chart
    Given the trader changed charts on the TV
    When the trader selects Sync now
    And <case>
    Then the TV's changes and chart stay as they were

    Examples:
      | case                                       |
      | OpenAlgo is not reached and there is no copy |
      | nothing is saved on the web                |
      | the web's setup is newer than the app reads |

  @TV-SY-05 @unit:src/features/chart/copy.test.ts @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/SyncNote.test.tsx
  Scenario Outline: The line under the top bar says chart sync's state only when it applies
    Given <state>
    Then the line under the top bar reads "<sentence>"
    And it <button>

    Examples:
      | state                                                     | sentence                                                                    | button              |
      | the web's setup is newer than the TV's changes are based on | Chart setup changed on OpenAlgo web. Select Sync now to see it.           | offers Sync now     |
      | nothing is saved on the web                               | Open the chart on OpenAlgo web once to bring its setup here                 | offers no button    |
      | a TV that never synced cannot reach OpenAlgo              | Chart setup from OpenAlgo web will appear when OpenAlgo can be reached      | offers Sync now     |
      | the app is too old for the web's setup                    | Update the app to use your chart setup from OpenAlgo web                    | offers no button    |

  @TV-SY-05 @unit:src/features/chart/screen.test.tsx
  Scenario: A TV that synced before says when it last fetched
    Given the TV synced before
    When this run's read gets no answer
    Then the line reads "Chart setup comes from OpenAlgo web, as fetched on" followed by the day and time
    And it offers Sync now

  @TV-SY-05 @unit:src/features/chart/copy.test.ts
  Scenario: A device without Charts is told how to fix it
    Given the TV was signed in without "read:charts"
    Then the line reads "This device was not allowed to read charts. Sign it out and sign it in again with Charts ticked."
    And Sync now is not offered

  @TV-SY-05 @unit:src/features/chart/screen.test.tsx
  Scenario: Nothing is said while the first read is out
    Given an app open's first read is still out
    Then the line under the top bar says nothing about chart sync

  @TV-SY-06 @unit:src/core/chartsync/controller.test.ts @unit:src/features/chart/copy.test.ts @unit:test/appRoutes.test.tsx
  Scenario: A server without chart sync opens a single NIFTY pane
    Given the server's discovery has no chart_sync block
    When the chart opens
    Then chart sync sends nothing
    And the chart shows one pane on NSE_INDEX:NIFTY at 5m
    And Sync now is offered nowhere

  @TV-SY-07 @unit:src/core/chartsync/controller.test.ts @unit:src/core/chartsync/schemas.test.ts
  Scenario: A setup this build cannot read is not applied
    When the server's reply has an envelope version this build does not read
    Then the TV keeps its copy
    And nothing is applied

  @TV-SY-07 @unit:src/core/chartsync/controller.test.ts @unit:src/core/chartsync/modules.test.ts
  Scenario: Only listed OpenScript modules reach the page
    When the chart page asks for a script module
    Then it is served only when the setup lists its hash and it arrived intact
    And an indicator module is never served
