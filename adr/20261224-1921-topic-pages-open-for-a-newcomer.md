# Topic pages open with what the thing is, where the money goes and the takeaway

Status: accepted (2026-12-24, PR #592). Amends [20261219-1527-topic-page-length.md](20261219-1527-topic-page-length.md) and [20261220-1403-split-lasting-sections-and-status-sections.md](20261220-1403-split-lasting-sections-and-status-sections.md) (a trim may write a missing opening). Amended by [20261224-2023-bill-status-lives-in-data-not-text.md](20261224-2023-bill-status-lives-in-data-not-text.md) (the default section order)

## Context
The trimmed Online charters page (PR #588 at commit 0004206) met every length rule, but its analysis opened with two
sections on payment rates, never said what an online charter is, and said only in passing, sections later, that the
money goes through the sponsoring district. On Dec. 24, 2026, the
maintainer asked what a parent who doesn't know the subject should take away from it, and asked for the topic page rules
to require an answer. "Answer first" didn't catch it: each section led with its own answer, and no rule covered what the
page has to say first. No reviewer read the page as a newcomer.

## Decision
A topic page's opening (`## Analysis` to the end of its first `###` section) says in plain words what the thing is,
where the money goes and the takeaway, before technical detail or news (`STYLE.md`, "A topic page's opening"). Later sections
by default follow the order a newcomer would ask. The page editor reads the opening cold, before the rules and the rest of the
page, and reports what it could and couldn't tell (its check 6). The clarity reviewer checks that changed opening
sentences can be repeated by a newcomer. A trim may reorder sections and write the opening's missing sentences, from
documents already archived, listed apart from the cuts; a fresh page editor then repeats the cold read. Existing pages are fixed when their analysis next changes.

## Options weighed
- **Leave it to In short**: already says what the thing is, but in about 35 words with one main question, so it can't
  always carry where the money goes and the takeaway too. Not chosen.
- **A fixed "What this is" section on every page**: easy to check by script; adds the same heading to every page and
  can be filled in without helping anyone. Not chosen.
- **A rule plus a cold read by the page editor (chosen)**: tests what a reader takes in, not whether a heading exists.
  It's a judgement, so it reports and doesn't fail a check.
- **Keep trims to deletions and moves, and list a missing opening as a follow-up**: keeps a trim checkable by diff;
  publishes a shorter page that a newcomer still can't follow, then needs a second PR and review. Not chosen for the
  opening. Status sections' missing pieces keep that rule.

## Revisit when
Openings grow past what a newcomer needs, the page editor's cold read passes pages the maintainer finds unclear, or
trims start adding more than the opening.
