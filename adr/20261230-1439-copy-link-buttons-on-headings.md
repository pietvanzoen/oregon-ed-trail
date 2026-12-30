# Section headings link to themselves in the build, and a page script adds a copy-link button

Status: accepted (2026-12-30, PR #675)

## Context
Every section heading has an id, but a reader could get its address only from "On this page" or the page source. The
maintainer asked for GitHub's pattern, a link icon on hover that copies the section's address, and on seeing it asked that
the heading itself be a link that puts the section in the address bar, with the icon on hover only.

## Decision
`renderHeadingLinks` in `site-11ty/src/_includes/layout.js` wraps the text of every `h2` and `h3` with an id in the article
in a link to that id. It runs last, so "On this page" and the build's other heading patterns read plain headings. A heading
that already holds a link or button is left alone. `site-11ty/src/assets/heading-links.js` adds the copy button, which needs
JavaScript, and labels the heading and any section it names by the heading's text, so a screen reader doesn't read the
button as part of the name. "Link copied." shows in one live region at the foot of the window.

## Options weighed
- **Links in the build, button by script** (chosen): the links work without JavaScript, and nothing shows a control that
  can't work. Costs a build step and a script.
- **Both by script**: built first; one place for everything, but headings are plain text without JavaScript. The
  maintainer prefers progressive enhancement.
- **Icons always shown on touch screens**: built first; dropped at the maintainer's request. A tap on the heading shows the
  icon instead.
- **The button beside the heading, not in it**: needs no labelling, but a wrapper round every heading breaks the
  cards' `h2:first-child` layout.
- **A tick in place of the icon once copied**: the icon rules allow no ticks (`20261210-1924-one-icon-per-meaning.md`).

## Revisit when
Readers on touch screens don't find the icon, or two keyboard stops per heading slow keyboard users down.
