# OpenAlgo TV docs

What each document in this folder is for. The code and its tests are the truth; these documents describe them, and say
where they differ.

## Product

- [PRD.md](PRD.md): the product requirements for OpenAlgo TV 0.2.1, every requirement with an ID, acceptance criteria, its
  source files and the tests that cover it.
- [bdd/](bdd/README.md): the BDD specification, Gherkin scenarios for each product area, each tagged with its PRD
  requirement and its covering tests.

## Releases

- [releases/v0.1.0.md](releases/v0.1.0.md): the first release's notes: what the app does, what it needs, the setup, the
  known limits, security and testing.
- [releases/v0.1.1.md](releases/v0.1.1.md): two fixes from the owner's TV, and candles built and repaired as OpenAlgo
  web's `/trading` chart does.
- [releases/v0.1.2.md](releases/v0.1.2.md): the app on Google Play as well, with CI building a signed App Bundle.
- [releases/v0.2.0.md](releases/v0.2.0.md): every screen redrawn in the OpenAlgo v3 design.
- [releases/v0.2.1.md](releases/v0.2.1.md): candles rise in green and fall in red again.

## Design and plans

- [superpowers/specs/2026-11-30-openalgo-tv-design.md](superpowers/specs/2026-11-30-openalgo-tv-design.md): the design:
  intent, constraints, each screen, the chart, chart sync, watchlists, security, CI, the release process and the owner's
  rulings.
- [superpowers/plans/2026-11-30-m1-signin.md](superpowers/plans/2026-11-30-m1-signin.md): Milestone 1's plan, an
  installable app that signs in.
- [superpowers/plans/2026-11-30-m2-chart.md](superpowers/plans/2026-11-30-m2-chart.md): Milestone 2's plan, the chart.
- [superpowers/plans/2026-12-01-m3-watchlist-optionchain.md](superpowers/plans/2026-12-01-m3-watchlist-optionchain.md):
  Milestone 3's plan, the watchlist with market depth, and the option chain.

## Shared code

- [shared-from-mobile.md](shared-from-mobile.md): every file copied from OpenAlgo Mobile, with the commit it came from and
  what the TV changed.
