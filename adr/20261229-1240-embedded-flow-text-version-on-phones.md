# On a narrow screen, an embedded flow diagram shows its text version instead of the picture

Status: accepted (2026-12-29, PR #660). Superseded by
[20261230-1526-flow-diagrams-keep-the-picture-on-phones.md](20261230-1526-flow-diagrams-keep-the-picture-on-phones.md)

## Context
[20261125-0411-visuals-as-derived-entities.md](20261125-0411-visuals-as-derived-entities.md) chose one drawing that
scales down on phones, where readers zoom. `flow.js` draws one SVG 760 units wide, which scales with the figure. Embedded in a guide on a 390px phone, box labels
come out about 6px tall and stop lines about 5px, and the readable text version sits closed under them. A flow's own page
lists every step under the picture, so only embeds are affected.

## Decision
When an embedded flow is under 600px wide, CSS hides the picture and shows its text version open, in the same markup:
`::details-content` makes the closed `<details>` visible and its summary is hidden. The notes stay out, since the "Sources and
notes" link right under the list leads to them. The rules sit in `@supports selector(::details-content)`, so an older
browser (before Chrome 131, Safari 18.4 or Firefox 143) keeps the picture and the closed text version. A flow's own page
keeps its picture at every width, for readers who want to zoom.

## Options weighed
- **The text version, opened by CSS** (chosen): one copy of the text and no script; needs a 2024-25 browser.
- **A second copy of the list, shown only on phones**: works in every browser, but doubles the text in the page, and
  glossary links (a term's first use only) would land in the copy some readers can't see.
- **A script that opens the text version on phones**: works in every browser, but leaves the unreadable picture above it
  unless CSS hides that too, and the page jumps when it runs.
- **The step cards from the flow's own page**: drawn as boxes with icons, but longer on a phone for the same steps.
- **The picture scrolled sideways, or a second phone drawing**: scrolling hides the other end of each arrow; a second
  layout needs its own arrow routing.

## Revisit when
Readers find the list too long in a guide, or a flow needs its picture on phones to make sense.
