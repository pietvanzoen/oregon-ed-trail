# Topic pages have a length limit, a test for what stays, and a page editor that reads the whole page

Status: accepted (2026-12-19, PR for the topic page length issue). Amended by [20261220-1403-split-lasting-sections-and-status-sections.md](20261220-1403-split-lasting-sections-and-status-sections.md) and [20261224-1921-topic-pages-open-for-a-newcomer.md](20261224-1921-topic-pages-open-for-a-newcomer.md) (a trim may write a missing opening)

## Context
The maintainer found some topic pages too long and deep in detail. Measured on Dec 19, 2026, Our analysis ran from
97 words (Results) to 2,621 (Virtual charters); 18 sections ran past 300 words on 8 pages, and "What the sources
say" was longer than the analysis on 12 of 13 pages. The existing rules ("What stays in Our analysis", no "(below)"
pointers, a part page past about 600 words) weren't enforced: the clarity reviewer reads only changed sentences.
A Fable reviewer found the length came mostly from archive-gap notes, method caveats, search notes, side topics and
too many sections, not from statute detail. Reading research: about 238 words a minute (Brysbaert 2019); web readers
read about 20% of a page (Nielsen Norman Group, 2008); policy briefs run 1,000 to 2,000 words. The maintainer
reviewed every page, picked trims, splits and model pages (Student Investment Account, GRB 2027-29), and agreed a
test on a hold-out of two sections not shown before.

## Decision
`STYLE.md`, "Length": Our analysis takes about 5 minutes, at most 1,300 words; an overview section past 600 words
becomes a part page; a sentence stays only if removing it would change its section's answer, with an always-keep
list, a history rule and a table of where other text goes. A trim deletes or moves text word for word.
`check_citations.py` counts prose words and warns (it doesn't fail yet) on a long page, a long overview section and a
"(below)" pointer; `--lengths` lists every page; `--kept`, its own CI step, fails when a citation leaves every topic
page, so a trim can't lose a source (a PR that removes a wrong citation on purpose is labelled `drops-citation`). A new page editor reviewer, on Fable where the session can choose, reads each changed page
whole, once, before the three reviewers, and reports cuts as should-findings; the clarity reviewer keeps wording only.

## Options weighed
- **One word limit on every page**: simple, but an overview page should split, not lose content. Not chosen.
- **A section-count limit**: counted pages with many short, clear sections as faults. Not chosen.
- **Fail the check now**: would fail 5 pages before their trims land. Warn now; the maintainer sets a date to fail
  once the trim PRs merge.
- **Add the length check to the clarity reviewer**: it reads only changed lines, in up to three rounds, and the
  whole page can't be judged that way. Not chosen.
- **A page editor reviewer plus the checker (chosen)**: the checker counts, the editor judges what earns its place.
  Costs one more agent on each PR that changes a topic's analysis.
- **Have the fact-checker confirm that moved facts kept their citation**: replaced by the `--kept` citation check,
  which needs no model.
- **Collapse "What the sources say" on the site**: not now; its length is only reported (`--lengths`).

## Revisit when
The trim PRs have merged (make the warnings errors from a set date), the 1,300 limit proves too tight or loose on
new pages, or the page editor's cuts are mostly declined.
