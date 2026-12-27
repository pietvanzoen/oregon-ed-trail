# The bill status refresh is a step of the watch-sources Action, and fails rather than guess

Status: accepted (2026-12-25, PR for #598); a past session can also be pulled by hand with `--session` (2026-12-26, #616; RUNBOOK, "Bill status")

## Context
The bills tracker (#356) needs one file that says where every education bill stands, refreshed each evening
(`20261224-0819-olis-api-bill-tracking.md`). `watch-sources` already pulls the session's bills from the same API each
evening, and has the deploy key that pushes to `main`. The maintainer decided on #598 that the refresh publishes without
review. The API's use agreement allows a full refresh once a day, from 5 p.m. to 6 a.m. Pacific
[SRC:legislature/open-data/acceptable_use_agreement.pdf p.1], and GitHub can start a scheduled run hours late.

## Decision
- **Where it runs:** `tools/olis_bills.py` is a step of `watch-sources`, after the digest. The Action's `measures` feed
  saves its response and the step reads it, so the list of bills is pulled once.
- **Hours:** the tool checks the clock itself. Outside the window it leaves the file alone and warns, whatever started
  the run, because this is a full refresh.
- **Status:** read from the bill's whole history, entry by entry, by the patterns in `tools/olis_action_stages.csv`. An
  entry no pattern matches, a referral to a committee the session doesn't have, or a listed bill missing from the API's answer
  stops the run before it writes. The site keeps the last good file and its date.
- **Which bills:** the rule in `20261224-0819-olis-api-bill-tracking.md`, also matching "referred to P-12 Education", the
  House committee's name from 2027 [SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.3].
- **Names:** no query asks for testimony, exhibits, `AtTheRequestOf` or agenda comments, which can name members of the
  public. A bill filed by request shows no sponsor.
- **One file per session,** `analysis/data/bill_status/<session>.json`. A run writes only the file of the session in the
  `measures` row, so the 2025 session's final statuses stay when 2027 bills arrive (decided by the maintainer, Dec. 25, 2026).

## Options weighed
- **A step in `watch-sources` (chosen):** one pull of the bills, one start time, no second backup to keep. A red run can
  now mean a feed or the bills; each has its own error line.
- **Its own workflow:** a red run would mean one thing, but it pulls the bills again and needs its own start on the
  maintainer's scheduler and its own late-run check.
- **`Measures.CurrentLocation` for the status:** one field, no walk, but it doesn't say whether a bill was heard, or
  when it passed each step. It serves as a test: on the 2025 session the walk ends in the API's current committee for
  2,657 of the 2,658 bills that stopped in one (our count).
- **One file holding the current session:** one path to read, but the first 2027 bills would replace the 2025 ones, and
  the 2025 bills' pages planned in #599 would disappear with them.
- **Skip entries that match no pattern:** never red, but a bill could show a wrong status with nobody told.

## Revisit when
A run is red often for wording that doesn't change a status, the API changes its terms, or a resolution (HJR, SJR) on
school money needs tracking: the walk covers House and Senate bills only.
