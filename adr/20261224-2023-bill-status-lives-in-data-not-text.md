# A bill's status lives in the bill data; topic pages explain what bills would change

Status: accepted (2026-12-24, PR #594); a live bill's status is now in `analysis/data/bill_status/<session>.json` ([20261225-1247-bill-status-refresh-in-watch-sources.md](20261225-1247-bill-status-refresh-in-watch-sources.md)). Amends [20261224-1921-topic-pages-open-for-a-newcomer.md](20261224-1921-topic-pages-open-for-a-newcomer.md) (the default section order)

## Context
Topic pages end well with the debate and the bills that would change the subject, then what isn't known (Online charters
as reworked in PR #588, the special education cap). During a session a bill's stage changes often, and nothing updates topic pages when it does.
A bill tracker is planned (#356).

## Decision
A topic page's section on bills says what they would change, what happened to earlier ones and why it's debated. It
doesn't say where a live bill is. That is kept in `analysis/bills.csv`, and the tracker will show it in two places on a
topic page: a bills card and a hover card on the bill's name. The text changes when a bill is filed, is amended to do
something different, becomes law, is vetoed or dies; #356 has the weekly watch triage open an issue for that, and until
then whoever works on the page or the bill does it. The default section order in `STYLE.md` now ends with this section
and the closing list, in place of a slot for a pending decision, which would have invited a live bill's status.

## Options weighed
- **Status in the data, context in the text (chosen)**: each fact has one home. A reader has to look at the card for the
  status, and until the tracker exists the page doesn't show it.
- **Status in the text, updated by sessions**: everything in one place; stale after any committee move that a session
  misses.
- **A status chip beside the bill's name**: visible while reading; chips in the text are citations here, and today's
  status beside an older sentence can contradict it.
- **Only a bills card, no section**: nothing to maintain by hand; doesn't say what the bills would change or why.

## Revisit when
The tracker ships, or readers can't tell from a topic page whether a bill is still alive.
