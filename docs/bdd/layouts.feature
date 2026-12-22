# PRD 5.7: TV-LY-01 to TV-LY-06
Feature: Layouts
  So that the TV shows as many charts as the trader wants to watch, within what the TV can hold
  As a trader with the TV remote
  I pick a layout from the top bar, and the TV keeps my charts as I change it

  Background:
    Given the TV is signed in and the chart is open

  @TV-LY-01 @unit:src/features/chart/layoutMenu.test.tsx @unit:src/features/chart/layouts.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: The Layout menu offers six layouts
    When the trader selects Layout in the top bar
    Then a side panel lists Web layout, 1 x 1, 2 side by side, 2 stacked, 1 + 2 and 2 x 2
    And the layout on screen is marked "Current" and focused

  @TV-LY-01 @code:src/features/chart/ChartScreen.tsx
  Scenario: The Layout menu's hint
    Given the Layout menu is open
    Then the hint reads "OK: pick · Back: close"

  @TV-LY-01 @unit:src/features/chart/layoutMenu.test.tsx
  Scenario: A pick before the chart is ready only closes the menu
    Given the chart is still loading
    When the trader picks a layout
    Then the menu closes
    And the layout does not change

  @TV-LY-02 @unit:src/dom/chart/grid.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: Going to a smaller layout and back shows the same panes
    Given a 2 x 2 layout with four panes the trader set up
    When the trader picks 1 x 1
    Then the active pane stays on screen
    When the trader picks 2 x 2 again
    Then the same four panes show, as they were

  @TV-LY-02 @unit:src/features/chart/screen.test.tsx
  Scenario: A layout pick never replaces the TV's chart choices
    Given the trader changed a pane's symbol on the TV
    When the trader picks another layout
    Then that pane keeps the symbol the trader chose
    And only Sync now replaces the TV's chart choices

  @TV-LY-03 @unit:src/features/chart/layouts.test.ts @unit:src/features/chart/layoutMenu.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario: New cells are filled in a fixed order
    Given the web layout has one pane on NIFTY
    When the trader picks 2 x 2
    Then the new cells show, in order, BANKNIFTY, the MCX CRUDEOIL front-month future and SENSEX
    And each is on the web's first pane's interval with no studies
    And none repeats what a kept pane shows

  @TV-LY-03 @unit:src/features/chart/layoutMenu.test.tsx
  Scenario: SENSEX takes the front month's place when the search finds none
    Given the symbol search for the CRUDEOIL front month fails
    When the trader picks a layout that needs it
    Then SENSEX fills that cell

  @TV-LY-04 @unit:src/features/chart/layouts.test.ts @unit:src/features/chart/screen.test.tsx @unit:src/features/chart/layoutMenu.test.tsx
  Scenario: Web layout puts the web's arrangement back with the TV's panes
    Given the trader changed the first pane's symbol on the TV
    When the trader picks Web layout
    Then the web's arrangement is back
    And the first pane keeps the TV's symbol

  @TV-LY-05 @unit:src/features/chart/layoutMenu.test.tsx @unit:src/features/chart/screen.test.tsx
  Scenario: A picked layout is kept across app opens
    Given the trader picked 2 side by side
    And the page laid it out within 5 s
    When the app is opened again
    Then the chart opens on 2 side by side

  @TV-LY-05 @unit:src/features/chart/layoutMenu.test.tsx
  Scenario: A page that does not lay the layout out in time changes nothing more
    When the trader picks a layout
    And the page does not lay it out within 5 s
    Then it is not kept as a TV change

  @TV-LY-06 @unit:src/core/chartsync/projectGrid.test.ts @unit:test/contract/projectGrid.contract.test.ts @unit:src/features/chart/screen.test.tsx
  Scenario: A web layout of eight charts shows its first four and says so
    Given the web layout has eight charts
    When the TV opens the web layout
    Then the first four charts in reading order show on an even grid
    And the line under the top bar reads "Showing 4 of the 8 charts in your OpenAlgo web layout"

  @TV-LY-06 @unit:src/features/chart/screen.test.tsx
  Scenario: A web layout that fits says nothing of the cap
    Given the web layout has four charts or fewer
    Then nothing is said about the cap

  @TV-PF-01 @manual
  Scenario: Four panes stay within the TV's memory limit
    Given the reference TV with 1,842 MB of memory
    When a 4-pane chart runs for a 30-minute soak
    Then app plus renderer memory stays at or under 420 MB
    And no renderer is lost and no low-memory kill happens
