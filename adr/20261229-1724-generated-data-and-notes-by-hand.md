# The Legislature's data is generated, and our notes on it are separate files joined by id

Status: accepted (2026-12-29, PR for #662)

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

The model this is the first part of is in `RESEARCH.md`, "The whole repo"; #663 to #666 build the rest.

## Options weighed
- **Two files joined by id (chosen):** a refresh can rewrite its file whole without touching our words. A reader of the
  data has to join them; `buildPeople` in the site build and `with_seats` in `tools/check_citations.py` do.
- **The refresh adds missing rows to `people.csv` and never edits them:** one file, but a changed district or party stays
  wrong until someone notices.
- **One file, with some columns generated:** one file to read, but a hand edit to a generated column is lost on the next run,
  and a merge conflict mixes the two.
- **CSV for the generated files:** like the rest of `analysis/data/`, but those rows each cite a source and are searched
  (`tools/search.py`); 3,600 membership rows would crowd both. JSON with a row per line, as in `bill_status/`, stays out of
  both and still shows a day's change line by line.
- **Hand-keep every seat the API drops:** no carried-over rows, but the daily refresh would fail each time a member left.

## Revisit when
The API gives people a stable id of its own, or sessions before 2023 are added: the queries start at 2023, and older
labels need their seats.
