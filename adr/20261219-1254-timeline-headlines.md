# A long timeline row marks its headline in bold; the home page card shows the headline or three lines

Status: accepted (2026-12-19, PR #538)

## Context
The home page's Coming up card printed the whole next timeline row. The Dec. 18, 2026, committee assignments row
(432 characters) filled a phone screen, and its links were hard to read on the dark card. The calendar feeds use the
same full text as each event's title.

## Decision
A row may open its event with its headline in bold: its first words, which read alone as what happened. The card
shows the headline, or the whole event as plain text cut at three lines when there is none. The calendar feeds use the
headline as the event title when there is one. The card shows plain text, no links, and is headed "Today" when the row is dated today (the site rebuilds daily at 1:17 AM Pacific).

## Options weighed
- **Cut the card at three lines (CSS only)**: smallest change, but long rows stop mid-word and feed titles stay long.
  Kept as the fallback for rows without a headline.
- **The next three dates, two lines each**: shows more, but the card grows and each row is still cut mid-sentence.
- **A Headline column in timeline.md**: explicit, but every row, the parser, `check_citations.py`,
  `tools/olis_calendar.py`'s row format and the page builder would change.
- **The headline as the event's opening words in bold** (chosen): no new column and no tool change; on the timeline
  page the bold words lead the row.
- **Cut at the first colon or semicolon, without parentheses (render only)**: tried on every row; it drops meaning
  on rows ahead ("Day 160", "Revenue forecast" without "tentative date").

## Revisit when
Headlines need wording that isn't the row's opening words, or the OLIS calendar tool's rows need headlines.
