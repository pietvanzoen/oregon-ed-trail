# One list of people at /people/, a page for every legislator, and pages for the committees we describe

Status: accepted (2026-12-29, PR for #663)

## Context
The Legislature's lists give every legislator since 2023 and the committees they sat on
(`20261229-1724-generated-data-and-notes-by-hand.md`). The site had pages for the 23 people in our notes, at
`/who-decides/`, and none for a committee. Almost every legislator sponsored a bill in the tracker, so bill pages named people
with nothing to link to. The maintainer decided the shape on Dec. 28 and 29, 2026, from a mockup.

## Decision
- **Addresses:** `/people/` and `/committees/`, by the rule that each kind of page has its list at `/<name>/` (#661). The menu
  still says "Who decides". `/who-decides/` holds a `noindex` page that says where the list went.
- **One list with two views.** It opens on who decides, by committee. The other view is every legislator, with a search and
  filters. Both are in the page's HTML, so it works without JavaScript.
- **Every legislator gets a page**, from the generated files alone if we have no notes on them.
- **A committee gets a page only with a row in `analysis/committee_notes.csv`:** what it does has to be written and cited.
  Others show as plain text on a person's page.
- **A sponsor or voter is matched by session and label**, not by name. That needs no rules for shared last names, and finds a
  member's bills from their years in the other chamber.
- **"Sent here" means an action in the bill's history sent it there**, the rule the bill list's committee menu uses. A planned "subsequent
  referral" doesn't count: it often never happens.

## Options weighed
- **One list with two views (chosen):** one address for people. The page holds some legislators' rows more than once.
- **A second list at `/legislators/`:** simpler pages, but two lists of people, and a reader has to know which one has the person
  they want.
- **Opening on every legislator:** the full list first, but the question most readers bring is who decides the school budget.
- **A page for all 97 committees:** no committee left as plain text, but most have nothing to do with schools, and
  their pages would have no text of ours.
- **The bill's current committee instead of its history:** one field to read, but a bill that moved on no longer names the committees it
  went through.

## Revisit when
A session changes the codes or names of these committees, or sessions before 2023 are added.
