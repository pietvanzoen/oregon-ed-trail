# "On this page" is a closed row on phones and an open list on desktop, on every page that has it

Status: accepted (2026-12-30, PR #PRNUM)

## Context
Topics, guides, tools and three lists had an "On this page" box; people, committee and bill pages, up to 12 phone screens long,
had none. On phones the box sits above the summary, so an open list pushes the summary down, by about 320px on a long
bill's page. The maintainer picked the closed row from mockups and asked for it on every page with the box.

## Decision
Up to 900px wide the box is a closed `<details>`; above that it is an open list in the side column. The build writes both
and CSS shows one. People and committees get it from three sections, bills from five (67 of 606 when
added). "In short" counts as a section; the Legislature's summary doesn't when it opens a bill's page.

## Options weighed
- **Closed row on phones, links written twice** (chosen): about 70px on a phone and no script. Costs a second copy of the
  links in the HTML, and phone readers don't see the section names until they tap.
- **Open list on phones**: what GOV.UK does, but its list comes after the title and intro; ours comes before the summary.
- **Plain links in rows on phones**: every name shows, but it pushes the page down 145 to 235px.
- **One `<details>`, forced open by CSS on desktop**: no second copy, but a screen reader would hear "collapsed" for a list
  that shows.
- **One `<details>`, opened by a script on desktop**: the page changes after it loads, and the list stays closed without JavaScript.
- **Sticky list or a fixed "Contents" link**: covers part of a phone screen, and most of these pages have three to six links.
- **The box on every bill**: the build can't measure height, and pages with fewer sections are mostly two or three phone
  screens long. It would also narrow the text of the many bill pages with no side column.

## Revisit when
Readers on phones say they can't find a section, or browsers can open a `<details>` by screen width without a script.
