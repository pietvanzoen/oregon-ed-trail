# The timeline is listed under Tools but stays at /timeline/

Status: accepted (2026-12-27, PR #622). Since #661 the bill tracker is also listed under Tools at its own address: [20261226-1256-bills-tracker-pages.md](20261226-1256-bills-tracker-pages.md)

## Context
The timeline was in neither the top menu nor the footer: readers reached it mainly from the home page's Coming up card,
the About page and the budget guide. Tools is in the top menu and, since the bills tracker
(`20261226-1256-bills-tracker-pages.md`), holds more than calculators. The maintainer decided this on Dec. 26, 2026.

## Decision
`/tools/` lists the timeline, and the timeline's breadcrumb is Home, Tools. Its address stays `/timeline/`, and its
calendar feeds stay at `/timeline.ics` and `/meetings.ics`.

## Options weighed
- **List it, keep the address (chosen)**: two clicks from any page, and every link, bookmark and calendar keeps
  working. One page under Tools has no `/tools/` address.
- **Move it to `/tools/timeline/`**: the address matches the section, but GitHub Pages has no server redirects, so
  old links would get the 404 page or need a stub (`20261203-0019-topic-urls-under-topics.md`).
- **Leave it unlisted**: no work, but it stays hard to find.

## Revisit when
Hosting moves off GitHub Pages (then real redirects are possible).
