# PRD 5.2: TV-SI-01 to TV-SI-08
Feature: Sign in with a code
  So that no API key is ever typed or stored on the TV
  As a trader
  I approve a short code on OpenAlgo web and the TV signs itself in

  Background:
    Given the trader entered the address of an OpenAlgo server whose device sign-in is on
    And the code screen is open

  @TV-SI-01 @unit:src/core/auth/tv.test.ts @unit:src/core/auth/wire.test.ts
  Scenario Outline: The TV asks only for the charting scopes the server offers
    Given the server offers <offered>
    When the TV asks for a device code as "openalgo-tv"
    Then the scope it names is "<asked>"

    Examples:
      | offered                                                | asked                    |
      | read:market, read:charts, read:account, write:orders   | read:market read:charts  |
      | read:market only                                       | read:market              |

  @TV-SI-01 @unit:src/core/auth/tv.test.ts
  Scenario: The TV never asks for account or trading scopes
    When the TV asks for a device code
    Then it never names "read:account"
    And it never names "write:orders"
    And the scope field is never empty

  @TV-SI-01 @unit:src/core/auth/wire.test.ts @code:src/features/onboarding/copy.ts
  Scenario: Too many waiting sign-ins says so
    Given the server answers the code request with a 429 "temporarily_unavailable"
    Then the TV reads it as a refusal it may try again
    And the code screen reads "Too many sign-in requests are waiting. Try again in a few minutes."
    And Get a new code is offered

  @TV-SI-02 @unit:src/features/onboarding/device.test.tsx @unit:src/features/onboarding/deviceLook.test.tsx @unit:src/ui/QrCode.test.tsx
  Scenario: The code screen shows the code, a QR code and what the TV asks for
    When the server returns a device code
    Then the screen is titled "Sign in with a code"
    And it names the server's verification address to open on a phone or computer
    And the code is shown large, grouped as XXXX-XXXX
    And a 220 dp QR code holds the server's complete approval link
    And it reads "This TV asks to: see market data, see your chart setup."
    And "Code expires in" counts down in minutes and seconds from the server's expiry

  @TV-SI-03 @unit:src/features/onboarding/devicePoll.test.ts
  Scenario: The TV polls at the server's pace
    Given the code is waiting for approval
    Then one poll is in flight at a time
    And each poll goes no sooner than the interval after the last was sent
    And the interval is at least 1 s

  @TV-SI-03 @unit:src/features/onboarding/devicePoll.test.ts
  Scenario Outline: The TV slows down when the server asks
    When the server answers a poll with <answer>
    Then the interval <change>, capped at 60 s

    Examples:
      | answer     | change          |
      | slow_down  | grows by 5 s    |
      | a 429      | doubles         |

  @TV-SI-03 @unit:src/features/onboarding/devicePoll.test.ts @unit:src/features/onboarding/deviceLook.test.tsx
  Scenario: No reply keeps polling until the code expires
    When a poll gets no reply
    Then the screen reads "Can't reach the server. Still trying…"
    And polling goes on until the code's deadline

  @TV-SI-03 @unit:src/features/onboarding/devicePoll.test.ts
  Scenario: Back in the foreground a due poll goes at once
    Given the app was in the background while a poll fell due
    When the app comes back to the foreground
    Then the due poll is sent at once

  @TV-SI-03 @unit:src/features/onboarding/devicePoll.test.ts
  Scenario: Leaving the code screen drops even an approval in flight
    Given a poll is in flight
    When the poll loop is aborted
    Then nothing more is sent
    And the answer in flight is dropped, even an approval

  @TV-SI-04 @unit:src/features/onboarding/device.test.tsx
  Scenario: An expired code offers a new one
    When the code's deadline passes
    Then the screen reads "Code expired"
    And Get a new code has the focus

  @TV-SI-04 @unit:src/features/onboarding/device.test.tsx
  Scenario: A denied sign-in offers a new code
    When the trader denies the sign-in on OpenAlgo web
    Then the screen reads "Sign-in was denied on the OpenAlgo web."
    And a new code can be asked for

  @TV-SI-04 @unit:src/features/onboarding/device.test.tsx
  Scenario: Back on the code screen is Change server
    When the trader presses Back
    Then polling stops
    And the server step shows

  @TV-SI-05 @unit:src/core/auth/tv.test.ts @unit:src/core/auth/wire.test.ts
  Scenario: The TV keeps only its own scopes of what the server grants
    When the server grants more than "read:market read:charts"
    Then the TV keeps only "read:market" and "read:charts", on the approval and on every refresh

  @TV-SI-05 @code:src/features/onboarding/DeviceCodeTv.tsx
  Scenario: An approval without Market data is revoked
    When the approval does not include "read:market"
    Then the TV revokes it at once
    And the screen reads "This TV needs see market data, and the approval left it out."

  @TV-SI-05 @unit:src/core/auth/tv.test.ts @unit:src/core/credentials/status.test.ts
  Scenario: Signing in calls no account route
    When the approval arrives
    Then the TV saves it without a token check
    And the broker check the signed-in TV runs is "ping" alone
    And it never calls "funds" or another account route

  @TV-SI-06 @unit:src/features/onboarding/device.test.tsx @unit:src/core/auth/kit.test.ts @unit:src/core/auth/tokenStore.test.ts
  Scenario: An approval is saved so a start sees a finished sign-in or none
    When the trader approves the code
    Then the profile is saved first
    And the tokens go to the secure store, never AsyncStorage
    And the marker that the sign-in is finished is written last

  @TV-SI-06 @unit:src/features/onboarding/device.test.tsx
  Scenario: A save that fails revokes the grant
    Given the trader approved the code
    When the TV cannot save the sign-in
    Then it revokes the grant
    And the screen reads "Approved, but this TV couldn't save the sign-in. Get a new code to try again."

  @TV-SI-06 @code:src/app/(onboarding)/device.tsx
  Scenario: A code screen gone during the save leaves the outcome to the save
    Given the trader approved the code
    And the save has not finished
    When the code screen goes
    Then the approval is not revoked for leaving
    And a save that then fails revokes it
    But a save that succeeds keeps it

  @TV-SI-07 @unit:src/features/onboarding/device.test.tsx @unit:test/appRoutes.test.tsx @unit:test/signInCycle.test.tsx
  Scenario: Signed in, the TV opens the chart
    When the approval is saved
    Then the onboarding screens are replaced by the chart
    And every later app start opens the chart

  @TV-SI-08 @unit:src/core/auth/session.test.ts
  Scenario: An expired access token is refreshed once
    Given the TV is signed in
    When a request is answered 401 invalid_token
    Then the session refreshes the token once, with one refresh in flight
    And the request is retried

  @TV-SI-08 @unit:src/core/auth/session.test.ts @unit:src/core/services/services.test.ts @unit:test/appRoutes.test.tsx
  Scenario: A sign-in the server ended sends the TV to the server step
    Given the TV is signed in
    When the server revokes the sign-in
    Then the tokens, chart sync's copy, the desk and the watchlists' copy are deleted
    And the server step shows

  @TV-SI-02 @manual
  Scenario: Approving the code from a phone on a real TV
    Given the code screen on the reference TV
    When the trader scans the QR code with a phone and approves it on OpenAlgo web
    Then the TV opens the chart
