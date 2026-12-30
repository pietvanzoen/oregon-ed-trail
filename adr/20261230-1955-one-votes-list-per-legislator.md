# A legislator's page has one list of votes, with a row per bill

Status: accepted (2026-12-30, PR #684). Replaces the committee votes under sponsored bills in [20261227-1250-bill-names-link-by-year.md](20261227-1250-bill-names-link-by-year.md)

## Context
Legislators' pages showed floor votes on every bill, but committee votes only on bills the member sponsored, and not which
bills they carried on the floor. The saved bill data has all three (#682). A member of an education committee has up to
about 160 committee votes, most on bills that also reached the floor.

## Decision
One **Votes** table: a row per bill, the committee votes beside the full-chamber vote, and "Carried this bill" where they did.
Each vote is a badge in words (blue, outlined or grey, never red and green) with the committee or capitol icon. Sponsored
bills no longer repeat the committee votes. The maintainer picked this from three mockups on Dec. 30, 2026.

## Options weighed
- **One list (chosen):** each bill once, both votes side by side, the shortest page. Most carried bills sit behind "Show all".
- **Two lists, floor and committee, with carried bills marked:** simple headings, but many bills appear twice.
- **Three lists, with carried bills on their own:** carried bills are easiest to find, but the page is the longest and a bill can
  appear three times.
- **A hand-written "What they've done" section:** says more about each bill, but only a few members would ever have one.

## Revisit when
Readers can't find the bills a member carried, or a member carries a bill they have no recorded vote on (the list leaves it out).
