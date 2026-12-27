# Headings are at most 70 characters, and a subheading's figures go in the first sentence

Status: accepted (2026-12-26, PR #619). Amends [20261127-0051-analysis-subheadings-and-lists.md](20261127-0051-analysis-subheadings-and-lists.md)

## Context
Nothing limited a topic page's `###` subheadings. On 2026-12-26, 11 of the 68 in Our analysis were over 70 characters
and the longest was 131; all 11 were full-sentence claims, some with figures and estimates. `STYLE.md` also
contradicted itself (#571): "Length" and the page editor wanted a subheading to state its section's answer, while the
"Yes" examples were phrases such as "What a draw needs". The guidance this draws on:
- Australian Government [Style Manual, headings](https://www.stylemanual.gov.au/style-manual-resources/government-writing-handbook/editors-tips/headings):
  at most 70 characters with spaces, key words first, avoid questions (read through search results only).
- GOV.UK, [Create a clear structure for your content](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-structure/):
  descriptive, most important information first, not questions.
- UK Office for National Statistics, [titles and headings](https://service-manual.ons.gov.uk/content/writing-for-users/titles-and-headings):
  preferably under 60 characters; a narrative title only when there is a clear story.
- Digital.gov, [headings](https://digital.gov/guides/plain-language/design/headings): statement and question headings
  both work; topic headings can be too vague.

## Decision
Every heading in reader-facing files, page titles and guide steps included, is at most 70 characters, under 60 if
possible. A page title names its subject. A `###` subheading states a short finding, or uses a "What…", "How…" or
"Whether…" phrase when the answer will change or doesn't fit. Figures, estimates and caveats go in the section's first
sentences, which state the full answer; the page editor judges the section against those. This settles #571 as its option B (phrases allowed,
the first sentence states the answer) with a preference for a finding; the clarity reviewer's "Answer first" check
already covers the first sentence. Vale's `FOS.HeadingLength` suggests a cut on added lines. The 13 subheadings and 5 page titles over the
limit were shortened in the same PR; no guide step was over.

Chart titles aren't covered: they state a takeaway and stand alone on each chart's page.

## Options weighed
- **Subheadings always state the full answer**: a reader who reads only the headings gets the numbers; headings run
  long, carry uncited figures, and go stale when a status section's answer changes.
- **Always a "What…" phrase**: stable and short; a skimming reader learns no findings.
- **A short finding, or a phrase when it doesn't fit (chosen)**: costs the numbers in a headings-only read, and a
  judgement each time.
- **Fail `make check` past 70 characters**: certain to be noticed; blocks a merge over wording, which Vale's rules
  here never do.

## Revisit when
Vale's suggestion is mostly declined, or readers miss findings that only the first sentences now give.
