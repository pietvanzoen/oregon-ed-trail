# Bill tracking reads the Legislature's OData API, and finds education bills by referral history

Status: accepted (2026-12-24, PR for #353). Built as in [20261225-1247-bill-status-refresh-in-watch-sources.md](20261225-1247-bill-status-refresh-in-watch-sources.md).
The rule for the include and exclude list was widened on Dec. 30, 2026 (#652): `RESEARCH.md`, "Bills", has the current one.

## Context
Bill tracking (#356) needs each education bill and where it stands. #353 asked what the Legislature's OData API
behind OLIS provides. `20261218-1246-olis-calendar-action.md` already reads meetings and agendas from it; this record
covers the rest. Cited files are under `sources/legislature/`; all were fetched Dec. 24, 2026. "Our count" means a
filter or count over the 2025 session's records (`olis/2025R1/api_2025r1_history_education.json` and
`api_2025r1_measures.json`), not a figure the Legislature publishes.

## What the API gives
- **Where it's documented:** the Legislature's open data page links the endpoint, its metadata, a data model and an
  acceptable use agreement [SRC:legislature/open-data/open_data_page.html]. The endpoint is
  `https://api.oregonlegislature.gov/odata/odataservice.svc`, with JSON on `$format=json` and no login. Cloud
  sandboxes and the fetch Action both reached it on Dec. 24, 2026; the calendar record's caution that cloud sessions can't count on reaching it still applies.
- **Terms:** the agreement asks clients to use the service rather than scrape the website, to take the metadata with
  the data and to report problems. It says the data has not been reviewed for accuracy and is not an official record,
  and that the service can be suspended if use significantly slows OLIS [SRC:legislature/open-data/acceptable_use_agreement.pdf p.2].
  It also says clients must accept it electronically [SRC:legislature/open-data/acceptable_use_agreement.pdf p.3];
  we were asked to accept nothing to use the API.
- **Rate limits:** the agreement gives no number. Queries can run on demand, a full refresh once a day between 5 p.m.
  and 6 a.m. Pacific time, and incremental refreshes as often as needed
  [SRC:legislature/open-data/acceptable_use_agreement.pdf p.1]. The watch-sources `measures` feed and the `olis-calendar` Action are started at 6:07 p.m. PST (7:07 p.m. PDT), inside that window, though a late backup run can fall outside it (`20261225-0740-evening-workflows-started-from-cloudflare.md`); whether a whole-session `measures` query counts as a full refresh is asked in #586. We found no other limit on the open data page or in
  the agreement.
- **Speed:** the agreement says the data is updated about every five minutes
  [SRC:legislature/open-data/acceptable_use_agreement.pdf p.1]. No session was running to test that. In the four 2025
  histories sampled (SB 141, HB 5047, SB 5515, SB 5516), `CreatedDate` is usually the day of the action, but some entries were made days or months later and
  backdated: SB 141's May 24, 2025, subcommittee assignment was entered May 28
  [SRC:legislature/olis/2025R1/api_sb141_history.json], and SB 5515's and SB 5516's assignments to the Ways and Means
  Education subcommittee carry an action date of Jan. 18, 2025, but were entered June 11 and May 28
  [SRC:legislature/olis/2025R1/api_2025r1_history_budget_bills.json]. Within one day, action dates and history ids
  can also be in different orders (HB 5047, same file). The first 2025
  session measure record was created Dec. 31, 2024
  [SRC:legislature/olis/2025R1/api_2025r1_first_created.json].

Every entity's fields are in the metadata [SRC:legislature/open-data/metadata.xml]. "From" is the session of the
earliest row (`legislature/open-data/earliest_*.json`), which doesn't show that older sessions are complete. Sessions
are listed from 2007 [SRC:legislature/open-data/sessions.json]. Samples are SB 141 (2025), as
`olis/2025R1/api_sb141_*.json`.

| Entity | Holds | From | Sample | Missing or limited |
|---|---|---|---|---|
| `Measures` | catch line, relating-to clause, current location and committee, chapter number, fiscal and revenue impact fields | 2007 | `api_2025r1_measures.json` | no subject or topic field |
| `MeasureHistoryActions` | dated action text by chamber, including referrals and floor vote tallies | 2007 | `history` | stages are free text |
| `MeasureSponsors` | sponsor, level | 2007 | `sponsors` | SB 141's only row has no sponsor code |
| `CommitteeMeetings`, `CommitteeAgendaItems` | meetings, agendas, what happened to each item | 2007 | `agenda_items` | |
| `CommitteeMembers` | members by session | 2007 | | |
| `Legislators` | one row per member per session: code, name, chamber, party, district | | | votes carry a name, not this code |
| `CommitteeVotes` | each member's vote | 2007 | `committee_votes` | a name such as "Sen Frederick", no member code |
| `MeasureVotes` | each member's floor vote | 2007 | `floor_votes` | a name, no member code |
| `MeasureDocuments` | bill text by version | 2007 | | links only |
| `MeasureAnalysisDocuments` | staff summaries, fiscal and revenue impact statements, budget reports | 2007 | `analysis_documents` | links only |
| `CommitteeMeetingDocuments` | exhibits | 2009 | `meeting_documents` | carries submitters' names: leave them out of `$select` |
| `CommitteeProposedAmendments`, `FloorLetters` | amendments, floor letters | 2011 | | links only |
| `CommitteePublicTestimonies` | testimony, position (support or oppose), link | January 2021 | `testimony` | carries members of the public's names: leave them out of `$select` |
| `CommitteeReports` | per the metadata, a committee's recommendation | | | every query returned HTTP 500 on Dec. 24, 2026 |

No entity has a field for meeting video [SRC:legislature/open-data/metadata.xml]. Large results come in pages (5,000
rows when checked), and the `odata.nextLink` is a relative address without `$format=json`.

## The education committee filter, tested on 2025
Committee codes are `HED` and `SED`; House higher education bills go to a separate committee, `HHED`
[SRC:legislature/olis/2025R1/api_2025r1_committees.json]. All counts below are our count of House and Senate bills.

- **Referral history:** 298 bills have an action beginning "Referred to Education" in either chamber (183 in the
  House, 149 in the Senate, 34 in both).
- **Current committee is the wrong test:** `CurrentCommitteeCode` is `HED` or `SED` for 192 of them. It misses 106,
  including all 52 that became law, because a bill's code changes or empties as it moves.
- **Sent elsewhere:** the State School Fund bill (SB 5516), the Department of Education's budget (SB 5515) and HB 5047
  went to Ways and Means and its Education subcommittee (`JWMED`) [SRC:legislature/olis/2025R1/api_2025r1_committees.json], never to the House or Senate Education committee
  [SRC:legislature/olis/2025R1/api_2025r1_history_budget_bills.json].
- **Misses:** a word screen of catch lines and relating-to clauses (school, teacher, kindergarten, Department of
  Education, State School Fund, student, K-12 and similar) finds about 64 bills (the count moves with the word list) never referred to `HED` or `SED`. Many are child care or
  higher education. By our reading of the catch lines, at least 25 are about K-12 schools: HB 2502, 2945, 2948, 3006,
  3012, 3061, 3130, 3274, 3403, 3404, 3445, 3446, 3707, 3881, 3953, 5037, 5043 and 5047, and SB 1, 701, 804, 849, 904,
  5515 and 5516 [SRC:legislature/olis/2025R1/api_2025r1_measures.json]. A revenue bill that changes school money
  without those words would not show up, so 25 is a floor.
- **Wrongly included, for a K-12 list:** about 37 of the 298 mention higher education terms
  (university, community college, tuition, higher education, postsecondary and similar), most of them referred in the
  Senate. That's a word screen too: a few also touch K-12.
- **Ways and Means Education:** adding actions beginning "Assigned to Subcommittee On Education" brings in 16 more
  bills, five of them from the 25 (HB 5037, 5043 and 5047, SB 5515 and 5516). The rest include other agencies'
  budgets and fees.

## Decision
Use the API for #356, not the OLIS web pages.

- **Which bills:** those with a "referred to Education" action (matched without regard to case: one 2025 action
  reads "be referred to Education") or an "Assigned to Subcommittee On Education" action,
  plus bills named in `analysis/bill_notes.csv`. Then a reviewed include and exclude list, for school bills sent to other
  committees, for revenue bills that change a listed mechanism (no automatic filter catches those), and for
  higher education and other agencies' bills. Each entry on that list records its reason, so the list stays a rule
  anyone can check rather than a pick.
- **Stage:** `MeasureHistoryActions` is the record. The latest action (by `ActionDate`, then `MeasureHistoryId`) says
  what last happened, though backdated entries (above) mean a refresh can change an older day's history; `Measures.CurrentLocation` and `CurrentCommitteeCode` say where the bill sits now. Mapping action
  text to named stages is #349's work.
- **Refresh:** once a day in the evening, Pacific time, during session, pulling the session's measures and history in
  full. Weekly is enough outside session.

## Options weighed
- **Referral history, plus the subcommittee, plus a reviewed list (chosen):** finds bills that have moved on. Costs a
  review of the list.
- **`CurrentCommitteeCode` in `HED` or `SED`:** one query, but drops every bill that passed its committee.
- **Committee agendas:** finds only bills that got a meeting.
- **Keywords over all measures:** catches bills sent elsewhere, with many false matches and no rule for revenue bills.
- **Scraping OLIS pages:** the agreement asks clients not to.

## Revisit when
A 2027 session pull shows referral wording other than the above, updates lag more than a day, the Legislature adds a
limit or an acceptance step, or `CommitteeReports` starts answering.
