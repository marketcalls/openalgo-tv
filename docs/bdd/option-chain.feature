# PRD 5.11: TV-OC-01 to TV-OC-10
Feature: Option chain
  So that the trader can read an option chain with Greeks from the sofa
  As a trader with the TV remote
  I open the chain for the active pane's underlying, move across strikes and open any leg's chart

  Background:
    Given the TV is signed in and the chart is ready

  @TV-OC-01 @unit:src/market/options/target.test.ts @unit:src/features/chart/screen.test.tsx @unit:test/appRoutes.test.tsx
  Scenario Outline: The chain opens on the active pane's underlying
    Given the active pane shows <instrument>
    When the trader selects Option chain in the bottom row
    Then the option chain opens on <underlying>

    Examples:
      | instrument                         | underlying                         |
      | NSE_INDEX:NIFTY                    | NIFTY on NFO                       |
      | BSE_INDEX:SENSEX                   | SENSEX on BFO                      |
      | NFO:NIFTY02DEC2626000CE            | NIFTY on NFO                       |
      | NSE:RELIANCE                       | RELIANCE on NFO                    |
      | MCX:CRUDEOIL19DEC26FUT             | CRUDEOIL on MCX                    |
      | BSE:RELIANCE                       | NIFTY on NFO, the default          |
      | NSE_INDEX:INDIAVIX                 | NIFTY on NFO, the default          |
      | CRYPTO:BTCUSD                      | NIFTY on NFO, the default          |

  @TV-OC-01 @unit:src/features/optionchain/optionchain.test.tsx @unit:src/features/chart/screen.test.tsx
  Scenario: Back returns to the chart
    Given the option chain is open from the bottom row
    When the trader presses Back
    Then the chart is in front with the focus on Option chain

  @TV-OC-02 @unit:src/features/optionchain/optionchain.test.tsx @unit:src/features/optionchain/useOptionChain.test.tsx
  Scenario: The chain shows 21 strikes around the ATM
    When the option chain opens on NIFTY
    Then the nearest expiry is shown
    And 21 strikes with the spot row are listed, the ATM row centred
    And the ATM call has the focus
    And the footer reads PCR, CE OI, PE OI and the time read

  @TV-OC-02 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: A long underlying gives up width first
    Given an underlying named in 40 characters
    Then Underlying shows one line with an ellipsis
    And the spot, its change and the view keep their width

  @TV-OC-03 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario Outline: The view shows prices or Greeks
    Given the view is <view>
    Then each side shows <columns>

    Examples:
      | view   | columns                       |
      | Prices | OI, IV, Change and LTP        |
      | Greeks | Delta, Gamma, Theta and Vega  |

  @TV-OC-03 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario Outline: In-the-money halves are shaded and every number reads on them
    Given the <theme> theme
    Then calls below the spot and puts above it are on the in-the-money fill
    And every number reads on both fills
    And the ATM strike is in ink with on-ink words, not the focus ring's colour

    Examples:
      | theme |
      | dark  |
      | light |

  @TV-OC-04 @unit:src/features/optionchain/useOptionChain.test.tsx
  Scenario Outline: The chain is read at the feed's pace
    Given the live feed is <feed>
    Then the chain is read every <interval>

    Examples:
      | feed                     | interval   |
      | live                     | 30,000 ms  |
      | polling, home network    | 5,000 ms   |
      | polling, tunnel          | 10,000 ms  |

  @TV-OC-04 @unit:src/features/optionchain/useOptionChain.test.tsx
  Scenario: A closed options exchange is read once and not polled
    Given NFO is closed at 18:00 IST
    When the option chain opens
    Then the chain is read once
    And it is not polled

  @TV-OC-04 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: Only the rows on screen hold live quotes
    Given the live feed is on
    Then only the mounted rows' legs hold live quotes, at most 18
    And leaving the chain releases every quote and stops the poll

  @TV-OC-04 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: A live tick renders only its own half
    When ten live ticks arrive for the focused leg
    Then only that leg's half renders
    And no strike row renders

  @TV-OC-05 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: A refresh keeps the focus on the same leg
    Given the focus is on a leg
    When a refresh shifts the strikes by one
    Then the focus stays on that leg
    When a refresh drops the focused strike
    Then the nearest strike's leg on the same side has the focus

  @TV-OC-05 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: A new chain does not take the focus from where the remote moved it
    Given the trader pressed Down to the expiries and Right twice before the first chain landed
    When the chain lands
    Then the focus stays on the pill the remote reached

  @TV-OC-05 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: Menu jumps to the shown expiry
    Given the focus is on a leg
    When the trader presses Menu
    Then the shown expiry's pill has the focus

  @TV-OC-06 @unit:src/features/optionchain/optionchain.test.tsx @unit:src/market/options/target.test.ts
  Scenario: The underlying picker lists the indices, then the watchlist's underlyings
    When the trader selects Underlying
    Then a side panel opens with "Search for an underlying" focused
    And it lists NIFTY, BANKNIFTY, FINNIFTY, MIDCPNIFTY, NIFTYNXT50, SENSEX, BANKEX and SENSEX50 under "Indices"
    And then the shown watchlist's underlyings under "From your watchlist"

  @TV-OC-06 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: The picker's search finds nothing or fails
    When the trader searches "XYZ" in the picker and nothing matches
    Then the picker reads "No underlyings match XYZ"
    When a picker search fails
    Then its sentence shows with Retry

  @TV-OC-06 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: Back closes the picker
    Given the picker is open
    When the trader presses Back with the keyboard down
    Then the picker closes
    And Underlying has the focus

  @TV-OC-07 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: No expiries offers another underlying
    Given an underlying with no option expiries
    When its chain opens
    Then the screen reads "No option expiries for RELIANCE."
    And Change underlying has the focus and opens the picker

  @TV-OC-07 @unit:src/features/optionchain/optionchain.test.tsx @unit:src/features/optionchain/useOptionChain.test.tsx
  Scenario: A failed refresh keeps the rows
    Given the chain is shown
    When a refresh fails
    Then the rows stay
    And the footer reads "Couldn't refresh at" followed by the time and "Retrying."

  @TV-OC-07 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: Loading shows the screen's layout, never a spinner
    When the first reads are out
    Then the header, the expiry row and empty ladder rows show

  @TV-OC-08 @unit:src/features/optionchain/useOptionChain.test.tsx
  Scenario: A re-read never empties a good expiry list
    Given the expiry list has expiries
    When a re-read lists none
    Then the list with expiries stays

  @TV-OC-08 @unit:src/features/optionchain/model.test.ts @unit:src/features/optionchain/useOptionChain.test.tsx
  Scenario: The expiry list is read again while the screen is open
    Given the option chain is open
    Then a list with expiries is read again after 15 minutes, and at the IST day change
    And an empty list is read again every 30 s
    And the list is read again at the market's open

  @TV-OC-08 @unit:src/market/options/expiry.test.ts
  Scenario Outline: An expiry's cut-off time
    Given an expiry on <exchange>
    Then it is past on its day from <time> IST

    Examples:
      | exchange | time  |
      | NFO      | 15:30 |
      | CDS      | 12:30 |
      | MCX      | 23:30 |

  @TV-OC-09 @unit:src/features/optionchain/optionchain.test.tsx @unit:src/features/chart/screen.test.tsx
  Scenario: OK on a leg opens its chart in the active pane
    Given the focus is on a call
    When the trader presses OK
    Then the chart is in front with that contract in the active pane
    And the grid stays as it was

  @TV-OC-09 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario: The chain keeps the screen awake while it shows
    Given the chain shows
    Then the screen is kept awake under the tag "openalgo-tv-option-chain"
    When the first read has failed
    Then the tag is released

  @TV-OC-10 @unit:src/features/optionchain/optionchain.test.tsx @script:scripts/no-orders.test.mjs
  Scenario: Nothing on the chain trades
    Then no focusable element names Buy, Sell or an order
    And there is no order ticket

  @TV-OC-05 @unit:src/features/optionchain/optionchain.test.tsx
  Scenario Outline: The remote on the option chain
    Given the focus is on <place>
    When the trader presses <key>
    Then <result>

    Examples:
      | place                   | key   | result                                         |
      | a call                  | Left  | the focus stays on the ladder                  |
      | a put                   | Right | the focus stays on the ladder                  |
      | the last expiry pill    | Right | the focus stays on the expiry row              |
      | a leg, no picker open   | Back  | the chart is in front with no pick             |
