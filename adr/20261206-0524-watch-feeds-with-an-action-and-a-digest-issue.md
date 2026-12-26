# Watched feeds are read by a daily Action that writes a digest issue; triage is a separate step

Status: accepted (2026-12-06, PR #333)

## Context
Key people put out positions in press releases before news covers them. On 2026-11-22 a manual check found four
statements on the Nov. 18 revenue forecast, none archived (#132). Cloud sessions usually can't reach
oregonlegislature.gov or oregon.gov; GitHub's runners can. The fetch-sources weekly refresh already detects
revised archived documents and logs them in `sources/_versions_log.csv`, but nobody reads that log.

## Decision
`tools/watch_sources.py` runs daily in the `watch-sources` Action. It reads the feeds in `watch/feeds.csv` (the
Legislature's all-press-release RSS feed and the Governor's newsroom list), keeps unseen items that match
school-funding keywords and aren't already queued, adds versions-log rows whose extracted text changed, and posts
them to one open `watch-digest` issue. Seen items are kept in `watch/seen.txt`, committed to the repo. Nothing is
archived from the digest: triage turns items into queue rows, news records or issues by the usual rules (#332).

Amended 2026-12-09: feeds can also be the Legislature's OData queries, for education committee hearings and for
newly filed bills (`measures`, one session per row). A session's first bills run lists a few hundred, so the
Action splits a digest across comments under GitHub's size limit.

Amended 2026-12-20: the hearings query also covers the full Ways and Means committee, the interim Emergency Board
and the Joint Committee on Public Education Appropriation. A `newsletters` kind reads a legislator's "Newsletters"
list on their member site through SharePoint's list feed, for 12 members picked by their 2027 roles (education,
budget and revenue chairs, presiding officers). Every new newsletter is listed, unfiltered: titles are generic and
the maintainer chose to see the content before adding a keyword filter. Members' own press release feeds were not
added, because the Legislature's press release feed already carries every member's and caucus's releases. Social
accounts stay out (`adr/20261219-2305-social-posts-are-leads.md`).

Amended 2026-12-21: a `videos` kind reads an official's YouTube channel through YouTube's own feed, first the
Governor's. Her Dec. 1 budget presentation was on her channel that day, but a one-time check on #252 found "none posted"
and it surfaced only on Dec. 21. Full-length videos are listed unfiltered (her last 15 videos over ten weeks
held 6) and Shorts are skipped. This is for recordings only; posts on social accounts stay out. A changed document now
shows up to five changed lines, added ones first, so a new link or figure is more likely to be seen in triage. Something not posted
yet gets a `blocked` issue with a `Recheck:` date, which the weekly triage works.

## Options weighed
- **Daily Action, digest issue, seen-list in the repo** (chosen): no model, stdlib only, reaches the sites, and the
  issue is a queue a person or a scheduled session can work through. Costs a small commit on main when something new
  is seen (marked `[skip ci]`).
- **Manual weekly check**: no code, but it was skipped in practice, which is how #132 happened.
- **A third-party feed service** (an RSS reader or alerting service): no code here, but it needs an account outside
  the repo, its state isn't visible to sessions, and the Governor's newsroom has no feed to give it.
- **Seen-list in the Actions cache instead of the repo**: no commits, but the cache expires after 7 days without use
  and isn't visible to sessions or reviewable.
- **A separate hash check of archived pages**: duplicates the weekly refresh, which already hashes every file; the
  versions log is reused instead.

## Revisit when
The digest is mostly noise after a month of triage (narrow the keywords, or drop pages that change every week), a
feed's layout changes, Google Alerts get added (#76), the newsletters section is mostly noise (add the keyword
filter, matched on the newsletter's own text), or the committee chairs change (update the newsletter rows).
