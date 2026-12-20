# Topic pages list positions and proposals generated from the CSVs

Status: accepted (2026-12-20, PR pending; issue #546)

## Context
Topic pages are getting a length limit (`20261219-1527-topic-page-length.md`), and positions no longer get a section in
Our analysis (STYLE.md, "Positions"). Reserves' hand-written "Positions on record" repeated rows in
`analysis/positions.csv` and `proposals.csv`, and the two copies had drifted. People pages already list each person's
rows from the CSVs; topic pages listed none.

## Decision
Each topic page gets a generated "Positions on record" card listing every `positions.csv` and `proposals.csv` row
whose `mechanisms` overlap the page's `mechanisms:` front matter, newest first: a tag for its kind (Proposal or
Stance) and one for each of its mechanisms, then who (linked to their people page when they have one), the date,
the stance, or the proposal with its amount, and its citation chip. A page with no matching rows gets no card. A
sole proposer's own stance on their proposal, dated the same day (`about` = the proposal's id, `actor` = its
`proposed_by`), is the same item: it shows as one Proposal row, worded as the stance (which carries no amount unless
it states one), with both rows' sources. A later stance on it, or one from a co-proposer, stays its own Stance row.
`check_citations.py` warns on a topic-page heading or bold-lead bullet naming positions, stances or proposals, so a
hand-written list doesn't come back. It sits after Our analysis, before What the sources say (at the end of a page
without that section)
(`site-11ty/src/_includes/archive/pages/topics.js`, `renderPositionsMarkdown`).
People pages apply the same merge (#565): the stance leaves the person's Positions table, and the proposal's row in
their Proposals table takes the stance's words and both sources (`findOwnStance` in `data.js`).

## Options weighed
- **A card in the main column after Our analysis** (chosen): the stances are one to three sentences each and carry
  citation chips, which need the column's width; it shows in "On this page"; on phones it comes before the documents.
- **A side box with the other asides**: keeps the main column shorter, but long stances wrap to many short lines in
  the narrow column, and on phones the side boxes come after the whole page.
- **One list with kind and mechanism tags** (chosen by the maintainer, Dec 20, from five mockups): keeps the time
  order and shows both facts; costs one short line of tags per row.
- **Proposals and stances as two lists**: clear, but loses the order of events.
- **Grouped by mechanism, or by mechanism then kind**: a row on two mechanisms repeats or needs "also" tags, and most
  pages have nearly every row on one mechanism today.
- **A table like the people pages'**: five columns scroll sideways on phones; a list reads the same at every width.

## Revisit when
A page's list grows past about 20 rows (then group by mechanism or cut to the latest per person), or the maintainer
moves it to the side column.
