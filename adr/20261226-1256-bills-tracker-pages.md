# Every education bill gets a page built from the status file, under its session's year

Status: accepted (2026-12-26, PR for #599); addresses changed Dec. 29, 2026 (#661). Related pages and the links from topics and people: [20261227-1250-bill-names-link-by-year.md](20261227-1250-bill-names-link-by-year.md). Ways and Means among the steps: [20261230-1957-ways-and-means-is-its-own-step.md](20261230-1957-ways-and-means-is-its-own-step.md)

## Context
`analysis/data/bills/<session>.json` says where every education bill stands (`20261225-1247-bill-status-refresh-in-watch-sources.md`):
290 bills in 2025. The maintainer decided on #356 and #599 that the tracker is a tool page with a list grouped by status and a
page for every bill, that only funding bills get our own summary, that "Past the committee deadline" is its own group, and that a
bill's address carries its session, because numbers start again each session.

## Decision
- **Addresses:** every kind of page has its list at `/<name>/` and each item under it, as topics and guides do (the maintainer's
  rule, Dec. 29, 2026, #661; people and committees: `20261229-1910-one-people-list-and-committee-pages.md`). So `/bills/` is a page of the sessions with each one's numbers; a session's list is `/bills/<year>/` and a
  bill `/bills/<year>/<bill>/`, and no address changes when a new session starts. The breadcrumbs lead back through them (the maintainer's choice),
  starting at Tools, where the tracker is still listed.
  Until a regular session has a file in `analysis/data/bills/`, its address holds a page built from its `session-<year>` row in
  `analysis/data/budget_calendar.csv` (Dec. 27), so it can be linked before any bill is listed. The list replaces it with no edit.
  The sessions page names a regular session as short or long. The year decides that (Oregon Constitution, Article IV, section 10), so it isn't stored.
- **Old addresses:** until Dec. 29, 2026 the tracker was at `/tools/bills/`. That address holds a `noindex` page that says where it
  went; old addresses of a session or a bill get the 404 page, which links to the tracker (`20261203-0019-topic-urls-under-topics.md`).
  Rows of `analysis/updates.csv` from before then keep the old address, and `LINKS` points it at the new one: editing them would make
  a union merge bring the old rows back in every open PR that adds a row (`20261219-1305-union-merge-for-append-only-files.md`).
- **Funding bills:** a bill whose summary names the State School Fund, or that our note marks (`school_funding` in `analysis/bill_notes.csv`, `20261229-1724-generated-data-and-notes-by-hand.md`).
- **Our text** is only for the few funding bills that matter most (the maintainer's choice, Dec. 26): each one has to be written, read and
  kept up when the bill changes. It is one Markdown file per bill, `analysis/bills/<session>-<bill>.md`, checked for citations like the rest of
  `analysis/`. A file whose bill, or a related bill, isn't on the list fails the build.
- **Steps:** the list is grouped by the steps of the How a bill becomes law diagram, and a side card counts them (the
  maintainer's choice, over three cards at the top, which pushed the bills off the first screen). A step's count and its group always hold the same bills. Agreement on amendments and the presiding officers' signatures
  share a step, because the records don't always show which one a bill waits for. Once the Legislature adjourns, a bill that died
  is grouped by where it died, even while the Governor still has others, unless another bill still waits at the same step: one "Stopped" group held 241 of 2025's 290 bills.
- **Words:** a bill whose session ended, or that lost a vote, before it became law "died" (the maintainer's choice, #651); a vetoed one
  is "vetoed" and counted apart, and one that lost a floor vote says "Voted down", since a chamber can vote again (SB 726 of 2025 passed four days later). The data's status for all three stays `stopped`. "What has happened" runs oldest first, like the steps above it (#653).
- **Bills sent to Ways and Means** are a choice in the menu below, not counted as school funding (#644). They had a button of their own until
  Dec. 30, 2026; the menu finds the same bills, so the maintainer dropped the button. The cost: a reader can no longer combine
  Ways and Means with a sponsor or another committee. Counting those bills as school funding would have taken 2025 from 30 to 77 of 300, some with nothing about school funding in their summary.
- **One menu for committee or sponsor** (the maintainer's choice, #647), one pick at a time, kept in the address (`?committee=house-education`, `?sponsor=ruiz`).
  Two menus could combine a committee with a sponsor but take more room above the list on phones. A native `<select>`, because a `<datalist>` accepts text that
  matches nothing and can't group its options.
- **Search:** bill pages are in the site search as a fifth kind, Bills. The list has its own search and filters.
  Results load 20 at a time: "education" now matches 386 pages, 279 of them bills, and each result is its own file.
- **Related pages:** bill pages are in a group of their own, ten and then "See more", so a sponsor of 30 bills doesn't get 30 links
  (`20261227-1250-bill-names-link-by-year.md`).
- **Quotes** show on a bill's page when their record names it (`bills`). Matching the number in the quote's context would put a
  2027 quote about 2025's SB 141 on the 2027 session's SB 141.
- **Accessibility check:** `a11y.js` still scans every page, bill pages included, now four at a time.

## Options weighed
- **A page per bill (chosen):** each bill can be linked, searched and shared. It adds about 290 pages a session: the build goes
  from 3.3 to 4 seconds, `_site/` from 12 to 20 MB, the search index from 1.3 to 2.9 MB in all (a search loads only the parts it needs).
- **The newest session's list at `/bills/`:** one click fewer, but its address moves when the next session starts, and every list
  needs links to the others.
- **Staying at `/tools/bills/`:** no shared link breaks, but bills would be under a menu group's address, unlike topics and guides.
- **A stub at every old session and bill address:** shared links keep working, but it adds a page per bill (hundreds a session) to
  every build, for links that are days old.
- **Bills opening inside the list:** one page, but no address for a bill and nothing for topics to link to.
- **Keeping bill pages out of site search:** a smaller index, but a reader who types "HB 2953" would find only pages that
  mention it.
- **Our summary as a column in `bill_notes.csv`:** no new file type, but several cited paragraphs in a CSV cell are hard to
  edit and review.
- **Scanning one bill page per status for accessibility:** faster, but the sample needs upkeep and misses what
  one bill's data does to its page. Scanning four pages at a time keeps the check at about 90 seconds.

## Revisit when
Another session's bills take the build past a minute or the accessibility check past a few minutes (then sample old sessions), or #600
adds bills to topic and people pages.
