# The page editor runs before the maintainer reads a page, the other reviewers after

Status: accepted (2026-12-30, PR #NNN)

## Context
On the English learner and poverty weights page (PR #427) the maintainer read the text in the session before the review
round. Several of the points they raised were ones the page editor checks for: sentences that didn't change a section's answer, and
sections that didn't open with it. The skill said the page editor runs first, but not that it runs before the maintainer.

## Decision
For a new page or a large rewrite, the page editor runs before the maintainer is asked to read. The three other
reviewers wait until the maintainer says the text reads right. No reviewer runs after each edit.

## Options weighed
- **Page editor before, the others after** (chosen): the maintainer reads a shorter page. Costs one Fable run on text
  the maintainer may still change.
- **All reviewers after the maintainer's read**: one round only, but the maintainer finds what the page editor would have.
- **All reviewers before**: the maintainer reads checked text, but their edits need a second full round.

## Revisit when
The maintainer's comments on edited pages still mostly repeat the page editor's checks.
