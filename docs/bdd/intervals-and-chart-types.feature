# PRD 5.4 and 5.5: TV-IV-01 to TV-IV-04, TV-CT-01 and TV-CT-02
Feature: Intervals and chart types
  So that each pane shows the timeframe and style the trader reads best
  As a trader with the TV remote
  I change a pane's interval and chart type from the pane menu or the top bar

  Background:
    Given the TV is signed in and the chart is ready
    And the pane menu is open on the active pane

  @TV-IV-01 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: The interval panel lists the web's favourites first, in plain words
    Given the web's interval favourites are 1m, 5m, 15m, 1h and D
    When the trader opens Interval
    Then the favourites are listed first, then the server's other intervals
    And each reads in words, such as "15 minutes", "1 hour" and "1 day"
    And the pane's interval is marked "Current" and focused

  @TV-IV-01 @unit:src/features/chart/paneMenu.test.tsx
  Scenario: Picking an interval changes the pane
    When the trader picks "15 minutes"
    Then the pane shows 15m
    And the menu closes

  @TV-IV-02 @unit:src/features/chart/screen.test.tsx
  Scenario: The top bar shows the interval's short code
    Given the active pane is on 5m
    Then the top bar's interval reads "5m"

  @TV-IV-03 @unit:src/dom/chart/chart.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario Outline: A pane opens on a sensible interval
    Given <case>
    Then the pane opens on <interval>

    Examples:
      | case                                         | interval                                  |
      | the pane has a saved interval                | the saved interval                        |
      | no saved interval, and the server offers 5m  | 5m                                        |
      | no chart sync                                | NSE_INDEX:NIFTY at 5m, in a single pane   |

  @TV-IV-04 @unit:src/dom/chart/lookback.test.ts @unit:src/dom/chart/paneFeeds.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario Outline: A pane's first load reaches back as OpenAlgo web does
    When a pane first loads on <interval>
    Then it asks for <days> of history, never more than 10,000 bars

    Examples:
      | interval | days      |
      | 1m       | 7 days    |
      | 5m       | 30 days   |
      | 15m      | 60 days   |
      | 1h       | 180 days  |
      | D        | 3 years   |

  @TV-IV-04 @unit:src/dom/chart/chart.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario: The panes share one bounded bar cache
    Then each pane holds at most 10,000 bars
    And the panes share one cache of at most 8 series and 40,000 bars

  @TV-CT-01 @unit:src/features/chart/paneMenu.test.tsx @unit:src/dom/chart/chart.test.ts
  Scenario: Chart type lists every type the library offers
    When the trader opens Chart type
    Then every chart type in the page's catalog is listed by name
    And the series transforms are offered: Heikin Ashi, Renko, range bars, line break, point and figure, and Kagi

  @TV-CT-01 @unit:src/dom/chart/grid.test.ts
  Scenario: A chart type the widget does not offer is refused once
    When a chart type the widget does not offer is posted
    Then it is refused
    And the refusal is said once with its pane

  @TV-CT-02 @unit:src/dom/chart/chart.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario Outline: Candles rise green and fall red in both themes
    Given the <theme> theme
    Then rising candles, their wicks and the last-price tag are the profit green
    And falling ones are the loss red

    Examples:
      | theme |
      | dark  |
      | light |

  @TV-CT-02 @unit:src/dom/chart/grid.test.ts
  Scenario: A pane saved on the web in the other theme draws the TV's colours
    Given a pane saved on OpenAlgo web with the light theme
    And the TV is in the dark theme
    Then the pane draws the dark theme's candles
