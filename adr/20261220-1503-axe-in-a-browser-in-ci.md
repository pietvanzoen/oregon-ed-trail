# Built pages and the calculator's states get an axe-core check in a browser in CI

Status: accepted (2026-12-20, PR #572)

## Context
html-validate checks the built markup but can't see what needs rendering: contrast, target size, and the states page
scripts make (the calculator's results and errors, citation cards, search results, filters, the phone menu).
`20261124-2226-linters-in-ci.md` said to add a browser check once the site gained more interactive parts; the
calculator, cards and filters are those parts. On Dec 20, 2026, axe-core 4.14.1 found no WCAG A or AA violation on
the 200 built pages, and one in the calculator at phone width: the "Why $0" links were 14 x 18 px, under WCAG 2.2's
24 px target size (2.5.8). The maintainer asked for the check, a manual checklist and the target fix.

## Decision
`site-11ty/a11y.js` opens every built page at desktop width, and a list of interactive states at desktop and phone
width, in Playwright's Chromium, runs axe-core with the WCAG 2.0-2.2 A/AA and best-practice tags, and fails on any
WCAG violation (`a11y-core.js`, tested). Best-practice findings and what axe can't decide are listed, not failed.
No baseline file: the site starts at zero. It runs in `pages.yml` after html-validate (about 80 seconds plus the
browser install) and as `make a11y`. Sessions run it only when they change `site-11ty/src/`; the code reviewer agent
leaves it to CI, and best-practice findings print one line per rule, to save session time and tokens. Automated checks miss many problems, so a change to an interactive part also
gets the hand checks in `fos-work-enhancement` step 4.

## Options weighed
- **Playwright script with axe-core (chosen):** real scripting for the calculator's multi-step states, the newest
  axe-core, and Playwright is what sessions already use for screenshots. Costs a browser install in CI and a script
  to keep up (code review, a pattern label). Playwright is pinned to the version cloud sessions have installed, so
  sessions run it without a browser download. Licenses: Playwright Apache-2.0, axe-core MPL-2.0 (unmodified, not
  shipped).
- **pa11y-ci with the axe runner:** config only, sitemap input, simple click and type actions; can't follow the
  calculator's multi-step states, pins an older axe-core and downloads its own Chrome through Puppeteer. LGPL-3.0.
- **Lighthouse CI:** a weighted subset of axe's rules behind a score that varies between runs; a score gate hides
  which rule broke.
- **`@axe-core/cli`:** static pages only.
- **A baseline of known violations (ratchet):** worth it only when starting from a backlog; there is none.
- **Failing on best-practice rules too:** 189 findings today (content outside landmarks on 168 pages, heading order
  on 18), none a WCAG failure; listed until fixed.

## Revisit when
The best-practice findings are fixed (then fail on them too), the site gains a dark theme (scan it), the check takes
more than a few minutes, or cloud sessions' preinstalled Playwright moves (bump the pin with it).
