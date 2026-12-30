# Drafts (LCs) are listed by hand until a session's bills arrive, and bills keep their draft number

Status: accepted (2026-12-30, the maintainer's choice). Adds to `20261226-1256-bills-tracker-pages.md`

## Context
Before a session, committees post some drafts of bills, called legislative concepts (LCs). Readers hear about them weeks before
the bills have numbers. The API has no record type for them: a draft is a PDF among an interim committee's meeting
documents (`CommitteeMeetingDocuments`), titled by hand in styles that vary by committee. Every 2023 to 2026 bill on our lists has
its draft's number in the API (`Measures.LCNumber`).

We checked what a list would catch. The House and Senate Education committees posted 38 drafts in December 2024, and all
became 2025 bills. But only 33 of the 300 bills we track for 2025 had a draft posted by any committee (our count,
from the API on Dec. 29, 2026).

## Decision
- **A short list by hand:** `analysis/data/bill_drafts.csv` holds the drafts the education committees posted that would do
  something specific about K-12 schools, each cited to its archived PDF. They show on the session's page until its bill list
  replaces that page (RUNBOOK, "Bill status"). Every draft that meets the rule is listed, so the list isn't a pick. Drafts that only order a
  general study of education and drafts about colleges are left out, and the page says so.
- **The draft number stays with the bill:** `tools/olis_bills.py` saves it as `lc`. The bill's page shows it, and searching the
  tracker for "LC 2575" finds the bill. It matches only after "LC", because draft numbers and bill numbers overlap.

## Options weighed
- **By hand (chosen):** four rows for about two weeks of use every other year, when the committees' last meetings before the session are over.
- **Read the drafts from the API daily:** needs title matching for each committee's style and text taken from PDFs, for a list that would
  still miss most bills.
- **Only the number on bills:** least work, but shows nothing before bills arrive.

## Revisit when
The API gets a record type for drafts, or committees start posting most bills as drafts.
