# Chart titles are at most 120 characters, and a longer one warns

Status: accepted (2026-12-26, PR #620)

## Context
Headings on reader-facing pages get a 70-character limit in PR #619. On 2026-12-26, 15 of 22 visuals had longer
titles, the longest 179. A visual's title states its takeaway, often with a time period, and each visual has its own
page, where the topic text isn't there to explain it.

## Decision
A visual's `title` is at most 120 characters and keeps to one finding; the subtitle, notes and chart carry the rest.
`tools/check_citations.py` warns past 120. The three titles over it (179, 153 and 144) were shortened in the same PR.

## Options weighed
- **The headings' 70 characters**: one number to remember; two-thirds of the titles would lose their finding or period.
- **No limit**: no work; titles kept growing into two or three findings.
- **120, as a warning (chosen)**: three titles change; the number is a judgement from the titles we have, not from a guide.
- **120, as an error**: can't be missed; blocks a merge over a number that is our own
  judgement. Page titles and descriptions do fail, because search results cut them off.
- **A Vale rule**: Vale reads only the Markdown pages, not the visuals' JSON.

## Revisit when
The warning is mostly ignored, or good titles keep needing more than 120 characters.
