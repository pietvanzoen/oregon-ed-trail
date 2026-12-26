# A spread across districts is a strip: one dot per district on one scale

Status: accepted (2026-12-26, PR #PRNUM)

## Context
#476 asked how much formula money each of the 197 districts gets per student and how far apart districts are. Every
chart on a topic page showed statewide totals, and no kind showed a distribution. The figures run from $11,929 to
$345,979, but 187 districts sit under $40,000. The calculator already draws one dot per district (its "Who gains and
loses" chart), redrawn by a page script at the browser's width.

## Decision
A new visual kind, `strip`: one dot per row of a district data file, placed by a derived row and sized by its students,
with a line at the state average. The scale starts at the round step under the lowest value and ends at the step over 95%
of the districts; the rest sit on the right edge, outlined, and are named with their figures under the plot. The site
draws it at build time, once for a wide figure and once for a narrow one, and CSS shows the one that fits. The dot
packing moved out of the calculator into `src/assets/swarm.js`, which both charts use. The text version is a table of
every district, in a box that scrolls. The visual cites the state average's row and, in its notes, the documents the
district figures come from; it doesn't list a citation per district.

## Options weighed
- **Drawn twice at build time (chosen)**: text keeps its size on a phone and there's no script; the dots are in the page
  twice (about 40 KB before compression).
- **One drawing that scales**: half the markup, but its text shrinks to about 5px on a phone.
- **A page script that redraws, as the calculator does**: fits every width; a script on every topic page that embeds it.
- **A scale that starts at $0 or reaches $345,979**: no clamped dots; 158 of the 197 districts would share about a
  fortieth of the width. Dots are read by position, not length, so the scale needn't start at zero, and the chart's first lines say
  where it runs from.
- **A bar per district**: 197 bars; hides the shape.
- **A citation per district**: 197 rows in the page's Sources list for one calculation repeated 197 times.

## Revisit when
A strip needs something other than districts or a unit other than dollars, or readers ask to find their district on the
plot rather than in the table.
