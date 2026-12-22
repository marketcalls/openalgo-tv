# PRD 5.1: TV-ON-01 to TV-ON-08
Feature: Onboarding and the server address
  So that the TV can sign in to the trader's own OpenAlgo server
  As a trader with the TV remote
  I type the server's address once and the TV tells me what the server offers

  Background:
    Given OpenAlgo TV 0.2.1 is installed on an Android TV
    And the remote is the only input

  @TV-ON-01 @unit:test/appRoutes.test.tsx @unit:test/signInCycle.test.tsx
  Scenario: A TV with no finished sign-in opens the server step
    Given the TV has no stored profile
    When the app starts
    Then the server address step is shown

  @TV-ON-01 @unit:test/appRoutes.test.tsx
  Scenario: A profile whose tokens are gone opens the server step
    Given the TV has a stored profile
    But its tokens were deleted
    When the app starts
    Then the server address step is shown

  @TV-ON-02 @unit:src/features/onboarding/screens.test.tsx @unit:src/features/onboarding/serverLook.test.tsx
  Scenario: The first run pre-fills the start of a home-network address
    Given the TV has never signed in
    When the server step opens
    Then the title reads "Connect to OpenAlgo"
    And the field holds "http://192.168."
    And the field has the first focus

  @TV-ON-02 @unit:src/features/onboarding/screens.test.tsx
  Scenario: After a sign-out the field holds the last server's address
    Given the TV signed out of a server
    When the server step opens
    Then the field holds that server's address
    And Continue checks it

  @TV-ON-02 @unit:src/features/onboarding/screens.test.tsx
  Scenario: The keyboard's Done key submits the address
    Given the server step is open
    When the trader types an address and presses Done on the TV keyboard
    Then the address is checked as if Continue were pressed

  @TV-ON-02 @unit:src/features/onboarding/screens.test.tsx
  Scenario: Typing clears an error line
    Given an error line shows under the field
    When the trader types in the field
    Then the error line goes

  @TV-ON-03 @unit:src/core/config/urlRules.test.ts @unit:src/features/onboarding/flow.test.ts
  Scenario Outline: An address the rules refuse says so and sends nothing
    Given the server step is open
    When the trader enters <address>
    Then the line under the field reads "<sentence>"
    And no request is sent

    Examples:
      | address                                   | sentence                                                                 |
      | nothing                                   | Enter your OpenAlgo server's address.                                    |
      | an address with a user name and password  | Leave the user name and password out of the address.                     |
      | plain http to a public host               | This address needs https. http is allowed only on your home network.     |

  @TV-ON-03 @unit:src/core/config/urlRules.test.ts
  Scenario Outline: Plain http is allowed only on the home network
    When the trader enters an http address whose host is <host>
    Then the address is <verdict>

    Examples:
      | host                          | verdict                 |
      | in 10.0.0.0/8                 | accepted                |
      | in 172.16.0.0/12              | accepted                |
      | in 192.168.0.0/16             | accepted                |
      | in 169.254.0.0/16             | accepted                |
      | in 100.64.0.0/10              | accepted                |
      | a .local name                 | accepted                |
      | a public name                 | refused: it needs https |

  @TV-ON-03 @unit:src/core/config/urlRules.test.ts
  Scenario: An address with no scheme gets one
    When the trader enters a home-network host with no scheme and no port
    Then the TV uses http with port 5000
    When the trader enters "demo.openalgo.in" with no scheme
    Then the TV uses "https://demo.openalgo.in"

  @TV-ON-03 @unit:src/core/config/urlRules.test.ts
  Scenario: A release build refuses the TV itself
    Given a release build
    When the trader enters localhost or a 127.x address
    Then the address is refused, because localhost is this TV, not the PC

  @TV-ON-04 @unit:src/features/onboarding/flow.test.ts @unit:src/core/auth/discovery.test.ts
  Scenario Outline: What the server's discovery says decides the next screen
    Given the trader entered a server's address
    When discovery and app-info answer <answer>
    Then the TV shows <screen>

    Examples:
      | answer                                                        | screen                                                  |
      | device sign-in on                                             | the code screen                                         |
      | device sign-in turned off                                     | the device-off screen                                   |
      | off because the server is not ready                           | the not-ready screen                                    |
      | a newer device sign-in version than the app reads             | the device-off screen                                   |
      | no Market data scope                                          | the device-off screen                                   |
      | sign-in links on another address                              | the device-off screen                                   |
      | no discovery, and app-info names OpenAlgo Desktop             | the Desktop not-yet screen                              |
      | no discovery, and a 1.x three-part version                    | the Desktop not-yet screen                              |
      | no discovery, and OpenAlgo web older than 2.0.3.7             | the update screen                                       |
      | no discovery, and OpenAlgo web 2.0.3.7 or later               | the device-off screen, saying the check did not answer  |

  @TV-ON-04 @unit:src/features/onboarding/screens.test.tsx @unit:src/features/onboarding/flow.test.ts
  Scenario Outline: A server that is not OpenAlgo, or cannot be reached, keeps the trader on the server step
    When the check finds <finding>
    Then the server step stays with the line "<sentence>" under the field

    Examples:
      | finding                       | sentence                                                                         |
      | no discovery and no app-info  | This doesn't look like an OpenAlgo server                                        |
      | no answer                     | Can't reach this server. Check the address and that OpenAlgo is running.         |
      | another non-answer            | Couldn't check whether this server offers device sign-in. Try again.             |

  @TV-ON-05 @unit:src/features/onboarding/screens.test.tsx @unit:src/features/onboarding/copy.test.ts
  Scenario: Device sign-in turned off names the admin page
    Given the server's device sign-in is turned off
    When the device-off screen shows
    Then its heading reads "Device sign-in is turned off on this server"
    And it names the server's Admin, Device sign-in page to open on a phone or computer
    And Check again has the first focus

  @TV-ON-05 @unit:src/features/onboarding/screens.test.tsx
  Scenario: Check again moves on once device sign-in is on
    Given the device-off screen shows
    And the admin has since turned device sign-in on
    When the trader selects Check again
    Then the code screen replaces the device-off screen

  @TV-ON-05 @unit:src/features/onboarding/screens.test.tsx
  Scenario: Check again that finds it still off stays
    Given the device-off screen shows
    When the trader selects Check again
    And device sign-in is still off
    Then the device-off screen stays

  @TV-ON-05 @unit:src/features/onboarding/screens.test.tsx
  Scenario: On OpenAlgo Desktop the admin page is its own
    Given a Desktop server that offers discovery with device sign-in off
    When the device-off screen shows
    Then it names the server's /admin page

  @TV-ON-05 @unit:src/features/onboarding/screens.test.tsx
  Scenario: Change server returns to the server step
    Given a notice screen shows
    When the trader selects Change server
    Then the server step shows

  @TV-ON-06 @unit:src/features/onboarding/screens.test.tsx @unit:src/features/onboarding/notReadyLook.test.tsx
  Scenario: A server that is not ready says what the admin must fix
    Given device sign-in is off because the server is not ready
    When the not-ready screen shows
    Then it tells the admin what is wrong
    And Check again has the first focus
    And Change server returns to the server step

  @TV-ON-06 @unit:src/features/onboarding/screens.test.tsx @unit:src/features/onboarding/updateLook.test.tsx
  Scenario: A server too old names the release to update to
    Given an OpenAlgo web server older than 2.0.3.7
    When the update screen shows
    Then it reads "Update OpenAlgo to 2.0.3.7 or later"
    And it names the version the server runs
    And it shows the update steps as text
    And Check again goes on once the server offers device sign-in

  @TV-ON-07 @unit:src/features/onboarding/screens.test.tsx @unit:src/features/onboarding/desktopNotYetLook.test.tsx
  Scenario: OpenAlgo Desktop is told it is not yet supported
    Given a server detected as OpenAlgo Desktop
    When the Desktop screen shows
    Then it reads "OpenAlgo Desktop does not offer device sign-in yet"
    And it names the Desktop version when known
    And Check again has the first focus

  @TV-ON-07 @unit:src/features/onboarding/screens.test.tsx
  Scenario: Check again goes on when Desktop offers device sign-in
    Given the Desktop screen shows
    And Desktop now offers device sign-in
    When the trader selects Check again
    Then the code screen shows

  @TV-ON-08 @unit:src/features/onboarding/serverLook.test.tsx @unit:src/features/onboarding/deviceLook.test.tsx @unit:src/features/onboarding/noticeFit.test.tsx
  Scenario: Every onboarding screen fits the TV in its fullest state
    Given the longest error, link and code an onboarding screen can show
    And a focused button grown
    When the screen is laid out at 960 x 540 dp
    Then it fits the 864 x 486 dp content box
    And every word is whole

  @TV-ON-01 @manual
  Scenario: The first-time walk on a real TV
    Given a TV that has never run OpenAlgo TV
    When a first-time user goes from the server step to the chart with the remote alone
    Then no step needs a key other than the arrows, OK and Back
