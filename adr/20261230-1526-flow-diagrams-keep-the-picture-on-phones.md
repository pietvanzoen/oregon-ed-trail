# Flow diagrams keep the picture at every width; phone readers zoom

Status: accepted (2026-12-30, PR #678). Supersedes
[20261229-1240-embedded-flow-text-version-on-phones.md](20261229-1240-embedded-flow-text-version-on-phones.md)

## Context
PR #660 hid an embedded flow's picture under 600px and showed its text version, because box labels are about 6px tall on
a 390px phone. The maintainer looked at it on an iPhone the day it went live and asked for the diagram back.

## Decision
An embedded flow shows its picture at every width, with the text version closed under it, as before PR #660. Phone readers
can zoom the picture or open the text.

## Options weighed
- **The picture, zoomed by the reader** (chosen): the diagram is there to see; its labels need zooming on a phone.
- **The text version in its place** (PR #660): readable without zooming, but hides the diagram and takes about four times the
  height.
- **A one-column phone drawing of the bill diagram**: readable boxes and arrows, but a second layout to maintain, and the
  dollar diagram's joining paths don't fit one column.

## Revisit when
Readers say they can't read the diagrams on a phone.
