# Vote explanations are read daily from the Legislature's web page, into a file of their own

Status: accepted (2026-12-30, PR for #654)

## Context
A legislator can file a written explanation of a vote. The Legislature lists them on
[a web page](https://www.oregonlegislature.gov/pcive/forms/cc.aspx), not in the API the bill tracker uses. The page loads
a session's rows when a reader opens it, from an address that needs no login. On Dec. 30, 2026 it listed 93 explanations
on 69 of our bills from 2023 to 2026.

Bill histories in the API say "Vote explanation(s) filed by Sollman", with no link. For 2025 and 2026 they name the same
filings as the page. For 2023 they miss those on five of our bills: HB 2656, SB 77, SB 239, SB 550 and SB 706.

## Decision
- **`tools/vote_explanations.py` reads the address the page itself loads its rows from** and writes
  `analysis/data/vote_explanations.json`: the bill, the submitter and date as listed, and the link. It is a step of
  `watch-sources` after the bills.
- **A failure doesn't hold up the bills.** It has its own step, file and error line, and the site keeps the last list.
- **It reads every session we have, each time.** A new session has no explanations at first, which looks the same as a
  page that changed. The run stops if a session
  that had some now has none.
- **It names itself without "Mozilla/5.0".** The site answers an agent that starts that way with a table that has no rows.
- **The bill's page links the document and says nothing about it.** A submitter whose name isn't in `people.json` as
  written shows without a link to a person's page.

## Options weighed
- **Read the page's own address (chosen):** complete and daily. It depends on the ids of a list and a view in the page's
  source, which the Legislature can change without notice.
- **Links by hand:** no code, and enough for the seven bills of 2025 and 2026, but not for the 62 of 2023 and 2024,
  and nobody would be told of a new one.
- **Build links from the bill histories:** they miss filings, and the file names follow no fixed pattern
  ("SB 141 Sollman 6-06-2025.pdf", "HB 2240 Findley June 21 2023.pdf").
- **A step inside `tools/olis_bills.py`:** one file per session, but a change to a web page would stop the bills' status
  too, and a past session's file could be refreshed only within the API's hours.

## Revisit when
The run is red because the page changed, or the API gains the documents.
