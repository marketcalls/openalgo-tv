# PRD 5.6: TV-IN-01 to TV-IN-07
Feature: Indicators
  So that the TV's charts carry the studies the trader relies on
  As a trader with the TV remote
  I add, remove and set studies from the pane menu, and the web's studies come with the chart

  Background:
    Given the TV is signed in and the chart is ready
    And the pane menu is open on the active pane at Indicators

  @TV-IN-01 @unit:src/dom/chart/chart.test.ts
  Scenario: All 113 built-in indicators are available
    Then all 113 openalgo-charts built-in indicators are registered, each with defaults

  @TV-IN-01 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Add an indicator from its group
    When the trader opens Add indicator, then Momentum, then picks RSI
    Then RSI is added to the pane
    And the menu closes

  @TV-IN-02 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Type to find sits at the top of Add indicator
    When the trader opens Add indicator
    Then a framed "Type to find" box has the first focus
    And no keyboard is raised
    And the hint reads "OK: type · Down: groups"

  @TV-IN-02 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Typed words find studies in every group
    Given the trader pressed OK in "Type to find"
    When the trader types part of a study's name in any case
    Then the matching studies from every group replace the groups
    And the hint reads "OK: type · Down: results"
    When the trader moves Down and presses OK on a result
    Then that study is added

  @TV-IN-02 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Words that find nothing say so
    When the trader types words no study name holds
    Then the panel reads "No indicators match" followed by the words
    And the hint reads "OK: type · Back: go back"

  @TV-IN-02 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Done closes the keyboard and keeps the focus on the box
    Given the TV keyboard is up over "Type to find"
    When the trader presses Done
    Then the keyboard closes
    And the focus is on the box

  @TV-IN-03 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Remove an indicator
    Given the pane has studies
    When the trader opens Remove indicator and picks one
    Then that study is removed from the pane

  @TV-IN-03 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: A pane with no studies offers only Add indicator
    Given the pane has no studies
    When the trader opens Indicators
    Then only Add indicator is offered

  @TV-IN-04 @unit:src/features/chart/paneMenu.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario Outline: Each kind of setting is changed with the remote
    Given the trader opened Indicator settings on a study
    When the focus is on a <kind> setting
    Then <action> changes it

    Examples:
      | kind    | action                                                                  |
      | number  | Left and Right, by its step within its bounds                            |
      | switch  | OK                                                                       |
      | choice  | Left and Right, cycling                                                  |
      | colour  | OK, then a pick from Blue, Red, Green, Orange, Purple, Teal, Grey, Black and White |

  @TV-IN-04 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Apply posts only a change, and Back cancels
    Given the trader changed a setting
    Then each setting's hint ends "Back: cancel changes"
    And the Back button's hint reads "OK: cancel changes"
    When the trader selects Apply
    Then the new settings are posted to the pane
    But Apply with nothing changed posts nothing
    And Back drops the changes

  @TV-IN-04 @unit:src/features/chart/paneMenu.test.tsx @unit:src/dom/chart/grid.test.ts
  Scenario: A setting its study turns off is dimmed and inert
    Given a setting whose study turns it off with the current settings
    Then its words are dimmed, never its focus ring
    And with the focus on it the hint reads "Off with these settings · Back: go back"
    And OK, Left and Right on it do nothing
    When the trader turns on the switch that governs it
    Then it is enabled at once

  @TV-IN-05 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: The channel keys page through a long list
    Given a list in the pane menu longer than one page
    When the trader presses Page Down
    Then the focus moves seven rows down
    When the trader presses Page Up
    Then the focus moves seven rows up

  @TV-IN-06 @unit:src/dom/chart/setup.test.ts @unit:src/dom/chart/openscript.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario: The web's studies come with each pane
    Given a web pane with built-in and OpenScript studies
    When the TV builds the chart
    Then each study is applied with its settings
    And the OpenScript studies are compiled on the TV

  @TV-IN-06 @unit:src/dom/chart/grid.test.ts @unit:src/features/chart/copy.test.ts @unit:test/appRoutes.test.tsx
  Scenario Outline: A study the TV cannot show is left out of its pane only
    Given a web pane with <study>
    When the TV builds the chart
    Then that study is left out of that pane only
    And Settings lists it with its reason

    Examples:
      | study                                   |
      | an unknown study                        |
      | a custom JavaScript study               |
      | an OpenScript study that cannot compile |

  @TV-IN-06 @unit:src/dom/chart/grid.test.ts
  Scenario: A web comparison is not drawn
    Given a web pane with a comparison
    When the TV builds the chart
    Then the pane draws its own series only
    And its other studies stay

  @TV-IN-07 @unit:src/dom/chart/grid.test.ts
  Scenario: Studies recalculate on repaired candles
    Given a pane with a study
    When history repairs a candle
    Then the study is calculated again from the repaired bars
