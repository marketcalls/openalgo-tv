# PRD 5.12: TV-ST-01 to TV-ST-07
Feature: Settings
  So that the trader can see what the TV is connected to and control it
  As a trader with the TV remote
  I open Settings from the top bar to read versions, switch the theme, sync and sign out

  Background:
    Given the TV is signed in and the chart is ready
    And the trader opened Settings from the top bar

  @TV-ST-01 @unit:test/appRoutes.test.tsx @unit:test/settingsLook.test.tsx
  Scenario: Settings shows the server and the versions
    Then it shows the server address, the OpenAlgo version, the app version and the theme

  @TV-ST-01 @unit:test/appRoutes.test.tsx @unit:src/core/services/services.test.ts
  Scenario Outline: The OpenAlgo version is the one the server runs now
    Given <case>
    Then the OpenAlgo version reads <value>

    Examples:
      | case                                                         | value                     |
      | the server was upgraded since the sign-in                    | the version it runs now   |
      | the server is still being asked and the TV kept no version   | "Checking…"               |
      | the server names no version at the sign-in or now            | "Unknown"                 |

  @TV-ST-02 @unit:test/appRoutes.test.tsx @unit:src/ui/theme.test.tsx @unit:src/core/config/prefs.test.ts
  Scenario: The theme switches and is kept
    Given the theme reads "Dark"
    When the trader presses OK on Theme
    Then the theme reads "Light" and every screen is in the light theme
    And the choice is kept on the TV

  @TV-ST-02 @unit:test/appRoutes.test.tsx
  Scenario: The theme has the one preferred focus
    Then the Theme pill has the first focus
    And Sign out does not

  @TV-ST-03 @unit:test/appRoutes.test.tsx
  Scenario: Chart setup says when it synced and Sync now syncs
    Given chart sync applies
    Then Chart setup says where the chart setup comes from and when it synced
    When the trader selects Sync now
    Then it reads "Syncing…" until the sync has run

  @TV-ST-03 @unit:test/appRoutes.test.tsx
  Scenario: Chart setup says what the TV's changes were made over
    Given the TV's own changes are on the chart
    Then Chart setup reads "Changes made on this TV, based on OpenAlgo web's setup of" followed by its time

  @TV-ST-03 @unit:test/appRoutes.test.tsx
  Scenario Outline: Sync now is absent where it can bring nothing
    Given <case>
    Then Settings offers no Sync now

    Examples:
      | case                                       |
      | chart sync is off on the server            |
      | the device was signed in without Charts    |
      | the app is too old for the web's setup     |

  @TV-ST-04 @unit:test/appRoutes.test.tsx @unit:src/features/chart/copy.test.ts
  Scenario: Left out on this TV lists what the chart could not show
    Given the web layout has eight charts, an OpenScript study that cannot compile and drawings
    Then Settings lists "rsi_div (could not be compiled)" on its chart
    And it says how many of the web layout's charts show
    And it says on how many instruments drawings stayed on OpenAlgo web

  @TV-ST-04 @unit:test/appRoutes.test.tsx
  Scenario: Over a layout the TV picked the cap is not mentioned
    Given the trader picked a layout on the TV
    Then the left-out list does not say "Showing 4 of the 8 charts"

  @TV-ST-05 @unit:test/appRoutes.test.tsx
  Scenario: Sign out asks first
    When the trader selects Sign out
    Then the screen asks "Sign out of OpenAlgo on this TV?"
    And Cancel has the first focus
    And nothing is sent yet

  @TV-ST-05 @unit:test/appRoutes.test.tsx
  Scenario Outline: The confirm can be left without signing out
    Given the sign-out confirm shows
    When the trader <action>
    Then nothing is signed out and the tokens stay

    Examples:
      | action          |
      | selects Cancel  |
      | presses Back    |

  @TV-ST-05 @unit:test/appRoutes.test.tsx @unit:src/features/account/signOut.test.ts @unit:test/signInCycle.test.tsx
  Scenario: Sign out revokes on the server and clears the TV
    Given the sign-out confirm shows
    When the trader selects Sign out
    Then the device is revoked on OpenAlgo
    And the tokens, chart sync's copy, the desk and the web watchlists' copy are deleted
    And the server step opens with the server's address filled in

  @TV-ST-05 @unit:test/appRoutes.test.tsx @unit:src/features/account/signOut.test.ts
  Scenario: Sign out with OpenAlgo unreachable signs out on the TV only
    Given OpenAlgo cannot be reached
    When the trader signs out
    Then the tokens are deleted all the same
    And the screen says the TV is signed out on this TV only and names the device to remove on the web's Connected devices page
    And Continue opens the server step

  @TV-ST-05 @unit:test/appRoutes.test.tsx
  Scenario: A store that cannot delete stays on Settings
    When the tokens cannot be deleted
    Then Settings reads "Could not sign out. Try again."

  @TV-ST-05 @unit:test/appRoutes.test.tsx
  Scenario: Back waits for a running sign-out
    Given the sign-out is running
    Then the hint reads "Signing out of this TV…"
    And Back waits for the sign-out's result

  @TV-ST-06 @unit:src/features/chart/keepAwake.test.tsx @unit:src/features/chart/screen.test.tsx
  Scenario: Settings lets the screensaver run
    Then the chart's keep-awake is released while Settings is in front

  @TV-ST-07 @unit:test/settingsLook.test.tsx
  Scenario: Settings reads as the v3 board
    Then each row's label is in the secondary text and its value in the text colour
    And Sign out's words are in the loss colour
    And the focused pill takes the accent ring
