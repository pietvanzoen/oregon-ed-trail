# A What's new row names every page it changed, by file or site address

Status: accepted (2026-12-27). Amends [20261121-1646-whats-new-from-a-csv.md](20261121-1646-whats-new-from-a-csv.md) (the `page` column)

## Context
A row in `analysis/updates.csv` could name one file under `analysis/`. Pages with no file there (the formula
calculator, the bills tracker, About, the list of topics) couldn't be named, so 32 of 149 rows linked nothing; a
change to several pages linked one of them; and a row that named a chart's file showed the file name, not a link. The
home page's cards had no links to the changed pages.

## Decision
`page` holds one or more pages split by `;`, the main one first: a file under `analysis/` (with an optional `#section`), or
the site address of a page with no file there, listed in `LINKS` (`entities.js`). What's new and the home page's
cards show them with the same function, `formatUpdateLinks` (`updates.js`). `check_citations.py` checks the files
and an address's form; the site build fails on an address that isn't in `LINKS`. `page` stays empty when no one page
shows the change (printing, the site's name). A change to one bill names `/tools/bills/`: bill pages aren't in
`LINKS`.

## Options weighed
- **Several pages in the `page` column** (chosen): every row keeps one place for its links, and old rows can be filled
  in without rewording them. Cost: a new page with no file needs a line in `LINKS`.
- **Links inside the row's text**: no change to the column, but long sentences would carry the links, and old rows
  would need rewording.

## Revisit when
Rows often name more than about four pages, so that the links outgrow the text.
