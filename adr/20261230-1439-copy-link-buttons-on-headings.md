# Section headings get a copy-link button, added by a page script

Status: accepted (2026-12-30, PR #675)

## Context
Every section heading has an id, but a reader could get its address only from "On this page" or the page source. The
maintainer asked for GitHub's pattern: a link icon on hover that copies the section's address.

## Decision
`site-11ty/src/assets/heading-links.js` puts a button inside every `h2` and `h3` with an id in the article. The heading's
text moves into a span, and the heading and any section it names are labelled by that span, so a screen reader doesn't
read the button as part of the name. "Link copied." shows in one live region at the foot of the window.

## Options weighed
- **A page script** (chosen): the button does nothing without JavaScript, and the search index, "On this page" and the
  build's heading patterns keep reading plain headings. Costs one small script on every page.
- **Markup in the build**: no change after load, but every reader of the built headings would have to skip the button.
- **A link that also changes the address bar**, as GitHub does: works without JavaScript, but a click jumps the page and
  adds a history entry. The maintainer asked for a copy.
- **The button beside the heading, not in it**: needs no labelling, but a wrapper round every heading breaks the
  cards' `h2:first-child` layout.
- **A tick in place of the icon once copied**: the icon rules allow no ticks (`20261210-1924-one-icon-per-meaning.md`).

## Revisit when
Readers on touch screens find the always-visible icons distracting, or the headings are rebuilt.
