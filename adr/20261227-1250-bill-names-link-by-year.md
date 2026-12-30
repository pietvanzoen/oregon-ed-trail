# A bill's name links to its page by the year written with it

Status: accepted (2026-12-27, PR for #600). Settles what `20261226-1256-bills-tracker-pages.md` left open on Related pages. The Bills card's length is now `20261227-1920-topic-bills-card-shows-ten.md`; committee votes on people pages are now in [20261230-1955-one-votes-list-per-legislator.md](20261230-1955-one-votes-list-per-legislator.md)

## Context
Every bill of a tracked session has a page (`20261226-1256-bills-tracker-pages.md`). Topic, people, glossary and guide pages name
bills in their text, and the numbers start again each session, so "Senate Bill 141" alone doesn't say which page it means.
The maintainer decided the rule on #600 (Dec. 26, 2026).

## Decision
- **The year decides.** A year after the number ("Senate Bill 141 (2025)", "HB 2767 of 2023", "(Oregon Laws 2018, chapter
  33)") names the session. A name without one takes the only year the page gives that bill. Two years, or none, and it stays
  text. So does a bill whose session has no pages here.
- **A missing year warns.** `check_citations.py` warns on a bill that no mention on the page dates. It reads names as the
  site does (`bill-mentions.js`), except that a name inside a quote never warns, because a quote isn't edited.
- **First mention only**, as for people and terms. The link carries a hover card: what the bill does, its stage and its last
  action. No status in the text.
- **Topic pages** get a Bills card after Positions on record, matched by `mechanisms` like that card. **People pages** get the
  bills a legislator sponsored, with their committee votes on them: school funding bills, then the rest behind "Show all".
- **Related pages:** a bill is listed on every page that names it or that its own page names, in a Bills group of ten, then "See more".
  Topics on its mechanisms and its sponsors get it too, besides their own section; members who only voted on it don't (the maintainer's choice, Dec. 27).
- **People** are matched by `findMember` (chamber, last name and initials). The names it has to tell apart are in a checked
  list in `test/archive-bill-lists.test.js`. A name it can't match shows as text on the bill's page.

## Options weighed
- **Link once the whole page is rendered (chosen):** the first mention is often undated ("In short") and the year comes later.
  `Page.render` marks each name and `linkBills` resolves it at the end.
- **Take the newest session's bill when there is no year:** nothing to edit, but on the day a new SB 141 is filed every old mention
  would point to the wrong bill.
- **An explicit `[[bill:...]]` tag at each mention:** exact, but every writer has to know it, and a missed one looks like
  plain text with no warning.
- **Every bill a legislator voted on in committee, not only those they sponsored:** shows how budget writers voted on the State School Fund
  bill, but a member of an education committee has about 100. Left out until asked for.

## Revisit when
A regular and a special session of one year use the same number (such a name links nothing now), or a topic's Bills card passes about 20 rows.
