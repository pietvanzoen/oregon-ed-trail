# The Legislature's data is generated, and our notes on it are separate files joined by id

Status: accepted (2026-12-29, PR for #662); bills added (2026-12-29, PR for #664); quotes added (2026-12-30, PR for #665). Amends [20261214-2307-mechanisms-proposals-bills-replace-decisions.md](20261214-2307-mechanisms-proposals-bills-replace-decisions.md) (`bills.csv`)

## Context
`people.csv` was typed by hand and held 23 people, with the name, party and district of each legislator copied from the
Legislature's site. Showing sponsors with their party, votes and committees needs every legislator in every session: 111
people from 2023 to 2026. The bills have the same problem: `bills.csv` repeats titles, sponsors and status that the daily
refresh already saves, and some are out of date (#664). The maintainer decided on Dec. 28 and 29, 2026 to keep generated
files and hand-written files apart.

## Decision
- **Each file has one writer.** `tools/olis_people.py` writes `people`, `legislative_memberships`, `committees` and
  `committee_memberships` in `analysis/data/legislature/`, daily, before the bills in `watch-sources`. People write
  `analysis/people/people_notes.csv`: area, roles, profile, source.
- **Notes are optional, joined by id, and never repeat a generated field.** `make check` fails when a legislator's row
  fills one, or when a row's person isn't in `people` and has no name and office of their own (the Governor, the ODE
  director, members elected but not yet listed). It only warns about someone first listed in the newest two years: the
  refresh that adds them reaches `main` unreviewed, and the site isn't published while the check fails.
- **A person's id is the path of their page** on the Legislature's site, lowercased: `oregonlegislature.gov/smithd`. The API
  blanks that address for some members who leave (Sen. Bonham, 2026); then the id already in the file stays, or the last
  name is used.
- **A seat is per session, and so is its label.** "Sen Linthicum" is two people in different sessions. `make check` and
  `tools/olis_bills.py` fail on a sponsor or voter whose label has no seat in the bill's session.
- **Members who left during a session** are missing from the API's list for it. The refresh keeps a seat it had while a
  saved bill or a committee uses the label, or while it's the person's only one; `tools/olis_left_members.csv` holds the
  five from before the tool existed.
- **The latest seat is the interim's.** 2025I1 runs until 2027, past the 2026 session, so it sorts after it.
- **Only legislators are kept from committee lists.** Task forces also seat members of the public (CLAUDE.md rule 7).

**Bills (#664):**
- **`tools/olis_bills.py` writes `analysis/data/bills/<session>.json`** (it was `bill_status/`), now with the session's name
  and start date and the floor votes. **`analysis/bill_notes.csv`** (it was `bills.csv`) holds id, mechanisms,
  school_funding and source. The title, sponsors, committee and status went: the generated file has them, or, for the
  title, the Legislature's summary.
- **School funding is a column.** Having a row used to mean it, so a bill couldn't have mechanisms without the mark: four
  bills on enrollment in online charter schools had it. A note decides; a bill with no note counts if its summary names
  the State School Fund.
- **A note's bill has to be in the generated file.** `make check` fails otherwise, and on any other column. The same goes
  for the bill a proposal or position names. A resolution isn't followed there, so it can't have a note.
- **Every roll call is saved, and pages show the vote on the bill.** Of the 321 roll calls on our bills from 2023 to 2026, 36
  are on motions, such as one to take a bill from its committee. A yes there isn't a yes to the bill, so a legislator's page
  leaves them out and shows the last yes or no on passing it, by the stage patterns in `tools/olis_action_stages.csv` or the words
  "repassed bill". Someone who voted no and then missed the vote on amendments shows as a no, not as excused. The data
  keeps each vote's text so another page can choose otherwise.

**Quotes (#665):**
- **A quote is kept only in `quotes_all.jsonl`,** and pages show it from there: a person's page, the topics on its
  `mechanisms`, the page of a bill it names and `/quotes/`. The profiles repeated most of them and had some the table lacked. Their
  copies go in #666.
- **`person` is an id, so everyone quoted has a page.** Someone who isn't a legislator needs a `people_notes.csv` row. What a
  committee wrote takes the committee's code: naming a co-chair would put a report's words in one person's mouth.
- **`mechanisms` is always there, `[]` when the words aren't about one,** so a missing tag is a choice, not an oversight.

The rest of the model is in `RESEARCH.md`, "The whole repo"; #666 builds more of it.

## Options weighed
- **Two files joined by id (chosen):** a refresh can rewrite its file whole without touching our words. A reader of the
  data has to join them; `buildPeople` in the site build and `with_seats` in `tools/check_citations.py` do.
- **The refresh adds missing rows to `people.csv` and never edits them:** one file, but a changed district or party stays
  wrong until someone notices.
- **One file, with some columns generated:** one file to read, but a hand edit to a generated column is lost on the next run,
  and a merge conflict mixes the two.
- **CSV for the generated files:** like the rest of `analysis/data/`, but those rows each cite a source and are searched
  (`tools/search.py`); 3,600 membership rows would crowd both. JSON with a row per line, as in `data/bills/`, stays out of
  both and still shows a day's change line by line.
- **Hand-keep every seat the API drops:** no carried-over rows, but the daily refresh would fail each time a member left.

- **Saving only votes on passage:** a smaller file, but a question about a motion would need the past sessions pulled again.
- **Floor votes in a file of their own:** the bills' file stays smaller, but two files per session have to be refreshed and
  read together, and a bill's committee votes are already in its record.

## Revisit when
A resolution matters enough to follow: `BILLS_ONLY` in `tools/olis_bills.py` leaves them out.
The API gives people a stable id of its own, or sessions before 2023 are added: the queries start at 2023, and older
labels need their seats.
