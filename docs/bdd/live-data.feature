# PRD 5.13 and 6.7: TV-LD-01 to TV-LD-08, TV-MK-01
Feature: Live data and markets
  So that prices and candles on the TV stay current all day
  As a trader
  I leave the TV on and it keeps itself live, from the socket or by polling

  Background:
    Given the TV is signed in to an OpenAlgo server

  @TV-LD-01 @unit:src/core/realtime/wsClient.test.ts @unit:src/core/services/services.test.ts
  Scenario: The socket authenticates with the token and carries prices only
    When the live feed opens
    Then it authenticates with the device's access token, which is never logged
    And it never asks for the order stream
    And an order frame from the server is dropped

  @TV-LD-01 @unit:src/core/realtime/wsClient.test.ts
  Scenario: The socket is kept alive
    Given the live feed is open
    Then it sends a ping every 25 s
    And no frame within 10 s of a ping reconnects

  @TV-LD-02 @unit:src/core/realtime/wsClient.test.ts
  Scenario: Reconnects back off
    When the socket closes again and again
    Then it reconnects after 1, 2, 4, 8 and 16 s, then every 30 s

  @TV-LD-02 @unit:src/core/realtime/wsClient.test.ts
  Scenario: Ten failures in a row hand the feed to polling
    Given the feed was never live this session
    When 10 connections in a row fail
    Then the feed polls
    And in the foreground it retries the socket on its own every 10 minutes

  @TV-LD-02 @unit:src/core/realtime/wsClient.test.ts
  Scenario: A feed that was live waits out an outage
    Given the feed was live this session
    When the socket keeps failing
    Then it keeps reconnecting every 30 s and does not hand off to polling

  @TV-LD-02 @unit:src/core/realtime/wsClient.test.ts
  Scenario: Silence on an open exchange reconnects
    Given the feed is live and an exchange it carries is open
    When no tick arrives for too long
    Then the socket reconnects

  @TV-LD-03 @unit:src/core/realtime/polling.test.ts @unit:src/core/config/urlRules.test.ts
  Scenario Outline: Polling paces itself by network and market hours
    Given the feed is polling a server on the <network>
    Then quotes, depth and chart prices are read every <rate>
    And five times slower while every polled symbol's market is closed

    Examples:
      | network        | rate |
      | home network   | 2 s  |
      | internet       | 5 s  |

  @TV-LD-03 @unit:src/core/realtime/polling.test.ts
  Scenario: Overlapping consumers make one call
    Given two screens poll the same symbols
    Then one deduplicated call goes per tick, in batches of 100
    And nothing polls while the app is inactive

  @TV-LD-04 @unit:src/core/realtime/wsClient.test.ts @unit:src/core/services/services.test.ts
  Scenario: The socket closes in the background and reopens in front
    When the app is in the background for 30 s
    Then the socket closes
    When the app is back in front
    Then the socket opens again and resubscribes

  @TV-LD-04 @unit:src/core/realtime/wsClient.test.ts
  Scenario: A short trip to the background keeps the socket
    When the app returns to the front within 30 s
    Then the socket stays open

  @TV-LD-05 @unit:src/core/services/services.test.ts @unit:src/core/credentials/status.test.ts @unit:src/core/realtime/wsClient.test.ts
  Scenario: A logged-out broker session is rechecked every minute
    Given the server's session with the user's broker is logged out
    And the app is in front
    Then the TV pings the server once a minute
    When the session is logged in again
    Then the live feed comes back

  @TV-LD-06 @unit:src/dom/chart/liveCandles.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario: Ticks build candles in the exchange's session
    Given an NSE pane on 1h
    When ticks arrive during the session
    Then candles are bucketed from 09:15, as OpenAlgo web builds them
    And a tick before the open makes no candle

  @TV-LD-06 @unit:src/dom/chart/liveCandles.test.ts
  Scenario Outline: Hourly candles follow each market's session
    Given a <exchange> pane on 1h
    Then its hourly candles <bucketing>

    Examples:
      | exchange | bucketing                     |
      | NSE      | start at 09:15 and end 15:15  |
      | MCX      | run to 23:00                  |
      | CRYPTO   | start on the UTC hour         |

  @TV-LD-06 @unit:src/dom/chart/liveCandles.test.ts @unit:src/dom/chart/grid.test.ts
  Scenario: The forming candle is repaired from history
    Given a pane shows live candles
    Then its tail is checked against history every 30 s while shown
    And 2.5 s after each candle closes
    And at once after a gap that skipped whole candles
    And a closed candle takes history's values while the forming one keeps its live close

  @TV-LD-06 @unit:src/dom/chart/grid.test.ts
  Scenario: Two panes on one instrument share one subscription
    Given two panes show the same instrument
    Then the page holds one live subscription for it

  @TV-LD-07 @unit:src/core/realtime/marketHours.test.ts
  Scenario Outline: Fixed market hours answer until the server's calendars arrive
    Given the server's calendars have not been read yet
    Then <exchange> is open <hours>

    Examples:
      | exchange | hours                          |
      | NSE      | 09:15 to 15:30 IST on weekdays |
      | NFO      | 09:15 to 15:40 IST on weekdays |
      | CDS      | 09:00 to 17:00 IST on weekdays |
      | MCX      | 09:00 to 23:55 IST on weekdays |
      | CRYPTO   | at all times                   |

  @TV-LD-07 @unit:src/core/realtime/marketHours.test.ts
  Scenario: An exchange the fixed hours do not know counts as closed
    Given an exchange the fixed hours do not list
    Then it counts as closed

  @TV-LD-07 @unit:src/market/chart/calendar.test.ts @unit:src/market/chart/marketOpen.test.tsx
  Scenario: The server's calendars decide once read
    Given the server's market timings and holidays were read
    Then whether a market is open follows them, anchored to IST
    And an open screen checks again every 60,000 ms

  @TV-LD-07 @unit:src/core/realtime/marketHours.test.ts
  Scenario Outline: Market hours do not depend on the TV's time zone
    Given the TV's time zone is <zone>
    Then the market hours are the same

    Examples:
      | zone              |
      | America/New_York  |
      | Asia/Kolkata      |
      | Pacific/Auckland  |

  @TV-LD-08 @unit:src/core/auth/scopes.test.ts @unit:src/core/http/client.test.ts
  Scenario: Every call is checked against the grant before it is sent
    When any code asks for an account read or an order write
    Then the call is refused and never sent

  @TV-LD-08 @unit:src/core/http/scheduler.test.ts @unit:src/core/services/services.test.ts
  Scenario: A ban stops traffic until the app is started again
    Given the server banned the TV's address
    Then every queued and new request is refused unsent and the live feed stops
    And nothing clears the ban while the app runs
    And an app open held while banned goes only once the ban is cleared

  @TV-MK-01 @unit:src/market/chart/marketOpen.test.tsx @unit:src/market/chart/calendar.test.ts
  Scenario: Crypto is open round the clock
    Given a CRYPTO symbol
    Then its market is open on a Saturday at 11:00 and at 03:00 IST

  @TV-MK-01 @unit:src/market/chart/marketOpen.test.tsx
  Scenario: An exchange neither source knows is closed
    Given an exchange the server's calendars do not list and the fixed hours do not know
    Then it counts as closed
