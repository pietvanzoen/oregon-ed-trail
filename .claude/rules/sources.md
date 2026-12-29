---
paths:
  - "sources/**"
---
# Rules for `sources/` (moved from CLAUDE.md; rule numbers kept)

## Path conventions for archived files (rule 2)
Archived files are cited as `[SRC:<path under sources/> p.<page>]` (`.claude/rules/analysis.md`, rule 2). Paths:
     - `gov/` Governor's office: recommended budgets, press releases, executive orders, letters
     - `legislature/olis/<session>/<docId>_<slug>.pdf` committee meeting documents from OLIS; a meeting's agenda is
       `legislature/olis/<session>/agenda_<committee code>_<YYYY-MM-DD-HHMM>.pdf`, and before an agenda is posted the
       meeting's API record `legislature/olis/<session>/meeting_<committee code>_<YYYY-MM-DD-HHMM>.json` (both queued by
       `tools/olis_calendar.py`)
     - `legislature/open-data/` the Legislature's open data (OData API) page, terms, data model, and API responses
       that aren't about one session; a session's API responses are `legislature/olis/<session>/api_<name>.json`,
       leaving fields that carry members of the public's names out of `$select` (`adr/` record on the OLIS API)
     - `legislature/bills/` measure text and staff measure summaries
     - `legislature/press/` caucus and committee press releases; `legislature/newsletters/` a legislator's email
       newsletter, as `<member>_<YYYY-MM-DD>_<slug>.html` (`<member>`: the member site's path, as in
       `oregonlegislature.gov/<member>`, which is also the id in `analysis/people/people_notes.csv`);
       `legislature/appointments/` committee assignment memos;
       `legislature/social/` an official's own social media post, caption text saved by hand, only as a last resort
       (see "Social media posts" below);
       `legislature/members/` legislators' official member pages and the member listings that link to them, and
       Secretary of State election results for legislative seats (`<election date>_general-election-results_<office>.html`)
     - `legislature/lpro/` Legislative Policy and Research Office reports (e.g. session summaries)
     - `legislature/laws/` Oregon Laws (session laws) chapters, as `<year>orlaw<NNNN>.pdf`
     - `legislature/ors/` Oregon Revised Statutes chapters; `legislature/constitution/` the Oregon Constitution;
       `legislature/calendar/` the Legislature's session and interim calendars;
       `legislature/process/` the Legislature's process pages, glossary and chamber rules
     - `ode/` Oregon Department of Education, incl. `ode/qec/` Quality Education Commission reports and minutes,
       `ode/ssf/` State School Fund estimates and transparency reports, `ode/charter/` charter school lists and
       guidance, `ode/correspondence/` ODE staff's email answers to questions sent for the archive (reply text
       and the question it answers, only when nothing else citable says it; RUNBOOK, "Email replies"), `ode/legislation/` ODE summaries of enacted legislation, `ode/enrollment/` enrollment reports,
       `ode/grants/` ODE grant allocation reports (for example High School Success), `ode/state-board/` State Board of
       Education board actions and materials, with meeting recordings in `ode/state-board/video/`, `ode/sia/` Student Investment
       Account legislative reports and progress-marker reports
     - `fiscal/oea/` Office of Economic Analysis forecasts; `fiscal/das/` Department of Administrative Services (budget instructions); `fiscal/lfo/` Legislative Fiscal Office; `fiscal/lro/` Legislative Revenue Office;
       `fiscal/dor/` Department of Revenue; `fiscal/sos/` Secretary of State Audits Division reports;
       `fiscal/pers/` Public Employees Retirement System (valuations, rate-setting memos); `fiscal/oebb/` Oregon Educators
       Benefit Board (health plan rates and renewal summaries)
     - `reference/` reference works (e.g. Oregon Encyclopedia) and other agencies' explainers; prefer a primary
       source when one exists
     - `districts/<district>/` district budget documents; `districts/pps/board/` PPS board documents, named
       `YYYY-MM-DD_<BoardBook document id>_<slug>.pdf` by meeting date and fetched from BoardBook's own URL; `orgs/<org>/` advocacy and association documents

## News records
6. News is copyrighted: store metadata, a summary in your own words, and at most short quotes (< 25 words each)
   with attribution. Never full article text. A recording from a news outlet's channel keeps only its transcript and
   a manifest line naming the `channel`, not the audio (`adr/20261219-2238-news-recordings-transcript-only.md`). (States Newsroom / Oregon Capital Chronicle allows republishing,
   but follow the same rule anyway for consistency.) A news record is our own summary, so it may be corrected:
   recheck it against the article (never from memory or another outlet), fix the summary or key facts, add a dated
   `note` saying what changed, and say so in the PR. Why: `adr/20261123-0249-correcting-news-records.md`.

## Social media posts
A social media post is a lead, not a source: the archive doesn't monitor social media, so citing the posts someone
happened to see would give a partial record. (An official's YouTube channel of recordings is different: the watcher
reads its feed, and a recording saved from it is a source like any other video.) Find what the post points at (a hearing, a press release, a letter, a
news report quoting the person) and archive that, citing it instead of the post. Only an official's or
organization's own post, and only when no other venue records the claim, may be archived (caption text, exact, saved
by hand under `legislature/social/` or the poster's folder) and cited; once another venue records it, cite that and
remove the post. Why: `adr/20261219-2305-social-posts-are-leads.md`.

## Key files
- `sources/_queue.csv` — what to fetch (url, path, title, date, kind, notes)
- `sources/_manifest.jsonl` — what was fetched (path, url, final_url, fetched_at, sha256, bytes, content_type)
- `sources/news/index.jsonl` — news records
- `sources/**/<file>.pdf.ocr.txt` — the PDF's text plus OCR of its picture-only pages, by `tools/ocr_pdfs.py` in fetch-sources
- `sources/**/<media file>.txt` — machine transcript of an .mp4/.m4a/.mp3/.wav/.webm, by the `transcribe` Action (or `tools/save_youtube.py` for YouTube recordings, run on the maintainer's Mac). The recording itself is kept in a `media-<year>` release, not in git; its manifest line's `stored_at` is the download URL (`adr/20261208-0730-recordings-in-releases.md`)
