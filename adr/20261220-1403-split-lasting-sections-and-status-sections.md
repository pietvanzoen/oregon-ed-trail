# Split only lasting sections; status sections keep a set shape on their overview

Status: accepted (2026-12-20, PR #567). Amends [20261213-2348-overview-and-part-topic-pages.md](20261213-2348-overview-and-part-topic-pages.md) and [20261219-1527-topic-page-length.md](20261219-1527-topic-page-length.md). Amended by [20261224-1921-topic-pages-open-for-a-newcomer.md](20261224-1921-topic-pages-open-for-a-newcomer.md) (a trim may write a missing opening)

## Context
`STYLE.md`, "Length" said an overview section past about 600 words becomes a part page, and the page editor's worked
example was Reserves' 834-word "Whether an economic trigger is met". Issue #548 split it out (PR #557); the new page
never said why a reader should care, and the maintainer folded it back into Reserves on Dec. 20, 2026, as about 370
words: the answer first, the three tests, why the jobs test is unclear, the forecasts that can settle it and who
decides. The section had grown with every quarterly forecast, so size alone was always going to call for a split.

## Decision
An overview section past about 600 words is trimmed first, and becomes a part page only if it is still past 600 words
and is a lasting section: one that stays true after the next forecast, report or vote (how a mechanism works, how a
decision gets made, history). A status section, whose answer a known coming event will replace, stays on its overview
in a set shape (`STYLE.md`, "Status sections"): the answer, what it decides, what would count, the next dated event
and what it settles, and who decides; each new report's figures go to "What the sources say". The page editor checks
the shape (its check 5) and never suggests splitting a status section. A trim stays deletions and word-for-word
moves: when a status section lacks a piece, the session asks the maintainer whether to write it now or list it as a
follow-up. `check_citations.py`'s length warnings say the same. Existing status sections are fixed when their page
next changes.

## Options weighed
- **Size alone (the old rule)**: simple to check; split a section that grows with each report into a page with no
  reason to exist (PR #557).
- **Trim first, then split only a lasting section (chosen)**: keeps the 600-word warning as a prompt; costs a
  judgement the page editor makes and the session can decline.
- **Every split needs the maintainer's yes**: safest; adds a wait to nightly runs, which can't ask.
- **Drop the section limit, keep only the 1,300-word page limit**: fewer rules; an overview could carry one
  1,000-word section.
- **Let a trim write a status section's missing sentences**: fills the gap at once; breaks the trim rule that keeps
  trims checkable by diff. Not chosen: the maintainer decides case by case instead.

## Revisit when
A part page made under the new test is folded back, the page editor's split suggestions are mostly declined, or
status sections keep going stale because no recheck issue follows them.
