# A topic's Bills card shows ten bills, then "See N more bills"

Status: accepted (2026-12-27, PR #PRNUM). Follows `20261227-1250-bill-names-link-by-year.md`, which said to look again past about 20 rows

## Context
The School revenue page's Bills card went from 3 to 22 rows when 19 Corporate Activity Tax bills joined the tracker (PR #625). On a
phone that is many screens of stopped bills before "What the documents say".

## Decision
The card shows the ten bills with the latest action. The rest are in a closed `<details>`, "See N more bills". They open for
printing, because paper has nothing to click. The maintainer chose this on Dec. 27, 2026.

## Options weighed
- **Ten, then the rest behind a click (chosen):** the same length as Related pages, and no new script or style. Older bills take one more
  click.
- **Every bill:** nothing hidden, but the page grows with each session tracked.
- **Only the bills of the newest session:** shorter still, but the older attempts would show only in the tracker.

## Revisit when
A bill that matters most to a topic falls past the tenth row because newer bills moved after it.
