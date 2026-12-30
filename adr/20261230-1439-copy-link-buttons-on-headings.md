# Section headings link to themselves and get a copy-link button, added by a page script

Status: accepted (2026-12-30, PR #675)

## Context
Every section heading has an id, but a reader could get its address only from "On this page" or the page source. The
maintainer asked for GitHub's pattern, a link icon on hover that copies the section's address, and on seeing it asked that
the heading itself be a link that puts the section in the address bar, with the icon on hover only.

## Decision
`site-11ty/src/assets/heading-links.js` wraps the text of every `h2` and `h3` with an id in the article in a link to that id,
and puts a copy button after it. The heading and any section it names are labelled by the link, so a screen reader doesn't
read the button as part of the name. A heading that already holds a link keeps it and gets only the button. "Link copied."
shows in one live region at the foot of the window.

## Options weighed
- **A page script** (chosen): the search index, "On this page" and the build's heading patterns keep reading plain
  headings. Costs one small script on every page, and headings that aren't links without JavaScript.
- **Markup in the build**: works without JavaScript, but every reader of the built headings would have to skip it.
- **Icons always shown on touch screens**: built first; dropped at the maintainer's request. A tap on the heading shows the
  icon instead.
- **The button beside the heading, not in it**: needs no labelling, but a wrapper round every heading breaks the
  cards' `h2:first-child` layout.
- **A tick in place of the icon once copied**: the icon rules allow no ticks (`20261210-1924-one-icon-per-meaning.md`).

## Revisit when
Readers on touch screens don't find the icon, or two keyboard stops per heading slow keyboard users down.
