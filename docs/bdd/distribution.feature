# PRD 7: TV-DS-01 to TV-DS-05
Feature: Distribution and release
  So that a TV installs and updates OpenAlgo TV safely from either channel
  As the owner releasing the app, and as a trader installing it
  I ship one signed build to GitHub Releases and Google Play

  @TV-DS-01 @script:scripts/release.test.mjs
  Scenario: The release key is the phone's and the package is the TV's
    Then the release certificate is OpenAlgo's release certificate, the one OpenAlgo Mobile is signed with
    And the package is "in.openalgo.tv"
    And the release asset is named "openalgo-tv-<version>.apk"

  @TV-DS-01 @script:scripts/release.test.mjs
  Scenario: One Gradle run builds the APK and the App Bundle
    When CI builds a release
    Then one Gradle run builds the APK and then the App Bundle, with the same key and ABIs

  @TV-DS-01 @script:scripts/release.test.mjs
  Scenario: The App Bundle passes Play's TV checks
    When the App Bundle is checked
    Then its certificate, package, versions and target SDK are checked
    And Play's TV manifest checks pass: the TV features, the TV launcher and its banner
    And its arm64-v8a libraries support 16 KB pages

  @TV-DS-02 @unit:test/config.test.ts @script:scripts/release.test.mjs
  Scenario: CI wants the version the app's config gives
    Given the app's config names version 0.2.1 and version code 5
    Then CI's APK and App Bundle checks want 0.2.1 and 5, never a fixed value or a run number

  @TV-DS-03 @script:scripts/release.test.mjs
  Scenario: The target SDK is Play's floor
    Then the TV builds at target SDK 36

  @TV-DS-03 @script:scripts/release.test.mjs
  Scenario: A fork's build keeps the debug key and says so
    Given a pull request from a fork, without the release secrets
    When CI builds the APK
    Then the APK name ends in "-debugkey.apk"
    And the summary names the debug key

  @TV-DS-03 @script:scripts/expo-check.test.mjs @script:scripts/boundaries.test.mjs @script:scripts/check-bundles.test.mjs
  Scenario: CI's checks job guards the code
    When CI runs its Checks job
    Then lint, types, unit tests, script tests, import boundaries, Expo dependency versions, bundle budgets, secret scans and the no-emoji check all pass

  @TV-DS-04 @script:scripts/release.test.mjs
  Scenario: release-check accepts only the release build
    Given the APK downloaded from main's CI run
    When release-check runs with the expected version and a higher version code
    Then it checks the certificate, the package, the version and the version code
    And it writes the APK and its .sha256 only when every check passes

  @TV-DS-04 @script:scripts/release-docs.test.mjs
  Scenario: The publish block stops at its first failed command
    Given the design's tag and publish block, pasted whole
    When one of its commands fails
    Then the block stops there
    And the release body's last line is the APK's SHA-256

  @TV-DS-04 @manual
  Scenario: The published asset's digest matches
    Given the GitHub release is published
    Then the asset's SHA-256 on the release page matches the APK release-check wrote

  @TV-DS-05 @script:scripts/install-tv.test.mjs @script:scripts/release-docs.test.mjs
  Scenario: Installing with adb from a computer
    Given a computer on the TV's network with adb
    When the trader runs "adb connect <tv-ip>:5555" and then "adb -s <tv-ip>:5555 install"
    Then the APK installs on the TV
    And install-tv.mjs runs both steps

  @TV-DS-05 @manual
  Scenario: Installing from the Play Store on the TV
    Given an Android TV or Google TV
    When the trader installs OpenAlgo TV from the Play Store
    Then it installs, and a later GitHub APK installs over it with no new sign-in
