# RUNBOOK: adding and refreshing sources

Answering questions needs none of this; see `.claude/plugins/fund-oregon-schools/skills/fos-research/SKILL.md`.

## Add a document (most common)
With Claude, `/fos-lead` does all of this for a lead and vets each document before merging. By hand:

1. Find the official URL (prefer the agency's own PDF over a news write-up). Copy it from a link on the agency's
   page; don't build it from a file-name pattern (dated names change when a document is revised).
2. Add a row to `sources/_queue.csv`: `url,path,title,date,kind,notes`. Pick `path` by the conventions in
   `.claude/rules/sources.md` (e.g. `fiscal/oea/2026-11_forecast.pdf`, `legislature/olis/2027R1/<docId>_<slug>.pdf`).
   End `notes` with `from: <page URL>` (the page the link was on), so a dead link can be re-found there.
3. Commit to `main` (or merge a PR). The **fetch-sources** Action runs on any change to the queue: it downloads
   new rows, writes `<file>.txt`, OCRs PDF pages with little text (see OCR below), appends to `sources/_manifest.jsonl`, runs the citation check and commits.
   It also runs on pushes to `claude/**` branches and commits the fetched files back to that branch, so an
   agent's PR can queue documents and cite them in one go. `python3 tools/check_sources.py` (also in CI) checks
   queue rows and that every archived file has a manifest line.
   The Action pushes with a deploy key (secret `FETCH_DEPLOY_KEY`, key listed under Settings → Deploy keys with
   write access), because the `main` ruleset requires PRs and only lets roles and deploy keys bypass it.
4. You can also start it by hand: Actions → fetch-sources → Run workflow (tick "refresh" to re-download everything).
5. Downloads are retried (3 attempts, on timeouts, connection errors, 429 and 5xx). If any row still fails, the run
   still commits what did download, then turns red; the job summary lists each failed path, error and URL. Failed
   rows stay in the queue: re-run the workflow, or fix the URL if the error is a 404.

Why an Action: Claude's cloud sandbox can't reach oregon.gov or olis.oregonlegislature.gov; GitHub's runners can.
On your own computer `python3 tools/fetch_sources.py` does the same (needs `pdftotext` from poppler for PDF text;
`tools/ocr_pdfs.py` also needs `tesseract`).

## Automatic merge of vetted sources PRs
After every document on a sources PR passes vetting (the vetting agent, `fos-work-issue/reviewers/sources.md`, or
`fos-lead` step 3 with the maintainer), the session adds the `vetted` label. The label reruns `check`; when it passes, the `source-pr-gate` Action
(`tools/source_pr_gate.py`) then approves the PR and turns on auto-merge, but only if the PR adds new files under
`sources/` and nothing else: no changed or removed file, nothing in `_prior/` or `orgs/`, the queue and manifest only
gain lines, every new manifest URL (and where it redirected) is on a host `check_sources.py` treats as official (government sites plus BoardBook, Invintus and the Oregon Encyclopedia), every added document has a manifest line and every queued row was
fetched on the branch. Anything else waits for the maintainer, with the reasons in the run summary. To hold a labelled PR, remove `vetted` and turn off auto-merge (the PR page's "Disable auto-merge"). A label older than the head commit's
push is ignored (the run says so): vet the new commit and add the label again. A push after
labelling removes the label, and the ruleset's "dismiss stale approvals on push" drops the approval (keep it on).
The watch-triage run adds it by the same rule. Why: `adr/20261218-1704-auto-merge-vetted-source-prs.md`, `adr/20261221-2300-watch-triage-prs-merge-when-vetted.md`.

Setup (maintainer, once): Settings → General → "Allow auto-merge"; Settings → Environments → new environment
`source-auto-merge` with deployment branches limited to `main` and a secret `SOURCES_APPROVE_TOKEN` (the approving
account's token, pull requests: write on this repo only); a `vetted` label. The merge uses `COPILOT_REVIEW_TOKEN`
(pietbot), so it starts the Pages deploy on `main`.

## Conflicting PRs
GitHub won't merge a PR with a conflict, and its merge button ignores `merge=union` (`.gitattributes`), so two PRs
that each add a row to `analysis/updates.csv`, the glossary, the queue or the manifest would block each other. After
each push to `main`, and hourly, the `merge-main-into-prs` Action merges `main` into every open PR GitHub marks as
conflicting, with git (where union applies, and two bumps of the plugin's version become a new one, a patch step above both:
`make merge-driver`, `tools/merge_plugin_version.py`), reruns `make derive`, and pushes with `FETCH_DEPLOY_KEY` so the PR's
checks rerun. Run it by hand from the Actions tab (`workflow_dispatch`). A conflict git can't resolve gets the
`merge-conflict` label, which the next run removes once the PR merges cleanly: merge `main` into the branch
yourself. The push, like any, removes a `vetted` label and dismisses an approval. Why: `adr/20261219-1305-union-merge-for-append-only-files.md`, `adr/20261224-2100-merge-driver-for-plugin-version.md`.

## Weekly refresh
The Action re-fetches everything on Monday mornings. A changed document keeps its old copy in `<dir>/_prior/`
and is logged in `sources/_versions_log.csv`. A document removed or moved upstream shows up as a failed download
(the run turns red); the archived copy stays. So does a PDF, spreadsheet or Word file whose download isn't that format (a bot check or error page
served as a normal response): it fails the same way and is never saved over the archived copy. Watch `gov/budget/grb_page.html` around Dec 1 for the 2027-29
budget link, then queue the budget PDFs themselves.

## Watched feeds
The `watch-sources` Action runs every evening, Pacific time (`tools/watch_sources.py`). A Cloudflare cron starts it, with
GitHub's own schedule as the backup (`adr/20261225-0740-evening-workflows-started-from-cloudflare.md`). A backup run that did the work has a warning on its page;
it means the Worker didn't start one that evening, and several in a row that its GitHub token has probably expired. It reads the feeds in `watch/feeds.csv`, keeps new
press releases and bills that match a keyword (school funding, plus session deadlines) (in the title or description; a bill's catch line or
"relating to" clause) and that aren't queued yet, adds archived documents whose text
changed in the weekly refresh, and posts them to the open issue labelled `watch-digest` (it opens one if none is
open). Items it has looked at are listed in `watch/seen.txt`, so each one appears once.

- **Add a feed:** a row in `watch/feeds.csv`: `kind` is `rss` for an RSS feed, or `links` for a page whose post links
  all contain `match` (the Governor's newsroom). Take the URL from a link on the agency's own page.
- **Newsletters:** a `newsletters` row is a legislator's "Newsletters" list on their member site, read through
  SharePoint's list feed: `https://www.oregonlegislature.gov/<member>/_layouts/15/listfeed.aspx?List=%7B<list id>%7D`.
  The list id is the `ctx.listName` next to `ctx.ListTitle = "Newsletters"` (or "Offsite Newsletters") in the source
  of the member's `Pages/news.aspx`. The feed shows only recently changed items, so an empty feed is normal. Every
  new newsletter is listed, with no keyword filter (titles like "Happy Holidays!" say nothing; a filter can come once
  the content is known). Members'
  press releases need no row of their own: the Legislature's press release feed carries every member's and caucus's.
  Rows follow the 2027 chairs of the education, budget and revenue committees and the presiding officers; change them
  when the chairs change.
- **Hearings:** the `hearings` row queries the Legislature's open data API for the committees named in its
  `$filter` (House and Senate Education, Ways and Means and its Education Subcommittee, the interim Emergency Board
  and the Joint Committee on Public Education Appropriation) and lists each held meeting once, linked to its
  Meeting Materials page (video, agenda, Recording Log). Add a committee by adding its code to the filter. The
  recording's download link has to be copied from the player by hand (see "Hearing video" below); a digest comment
  that lists new hearings starts by mentioning the repo owner, so GitHub emails them.
- **Videos:** a `videos` row is an official's YouTube channel, read through YouTube's own feed:
  `https://www.youtube.com/feeds/videos.xml?channel_id=<id>` (the id is `externalId` in the source of the channel's page; take
  the channel from a link on the official's site). Every full-length video is listed with no keyword filter ("Holds Media
  Availability" says nothing about schools); Shorts are left out. A digest comment that lists videos also mentions the
  repo owner, who saves the ones worth keeping with `tools/save_youtube.py` (see "Hearing video" below).
- **Changed documents:** each shows up to five changed lines, added (`+`) before removed (`-`); a long line is cut to
  where it first differs. It's a hint: the archived texts show the whole change.
- **Bills:** the `measures` row queries the API for every measure filed in one session and lists each one whose
  catch line or "relating to" clause matches a keyword, linked to its OLIS overview page. Presession-filed bills
  appear about two weeks before the session starts (the 2025 ones were posted Dec 31, 2024), so the first run lists
  a few hundred; the Action splits a long digest across comments. Change the `SessionKey` in the row for each new
  session (it also sets the session of "Bill status", below). "legislative measure" is a keyword so the resolution that sets the session's deadlines is listed; its dates
  go on the timeline by hand (below, "Not automated").
- **Triage:** a scheduled session works the digest weekly by the `fos-watch-triage` skill and opens a sources PR that
  merges on its own once labelled `vetted` (above); by hand, the same rules apply. The digest is a list of leads, not sources. For each item: queue the document (Add a document, above),
  add a news record, draft an issue, or drop it with one line saying why. Then comment what was done and close the
  issue; the next run opens a new one. Nothing is quoted or cited from the digest itself (CLAUDE.md rule 1).
- **A red run** at "Fail if a feed couldn't be read" means a feed couldn't be read or listed no items: check its URL, or whether the page layout changed.
  When every feed on `www.oregonlegislature.gov` fails with `HTTP 403`, the site refused the run: it happened on Dec. 22 and 25,
  2026, while runs on other days got through. The log shows the runner's IP address and the text of the refusal. The next run
  that gets through lists what was missed.

## Bill status
After the digest, the `watch-sources` Action refreshes `analysis/data/bills/<session>.json` (`tools/olis_bills.py`,
`adr/20261225-1247-bill-status-refresh-in-watch-sources.md`): every education bill of the session in the `measures` row of
`watch/feeds.csv`, with its status, steps passed, last action, next meeting, sponsors, committee votes, floor votes, documents and
history, and the session's name and start date from the Legislature's API. It is pushed to `main` without review, and the push starts a site build. Don't edit
the file by hand: the next run replaces it. Each session has its own file, and the first run that finds bills for a new
session creates it. An earlier session's file stays as its last run left it. Until a regular session has its file, a
`session-<year>` row in `analysis/data/budget_calendar.csv` gives it a page at the list's address (`/bills/2027/`)
with what the list will show and the session's dates; the list replaces it when the file arrives. Rows for that session in
`analysis/data/bill_drafts.csv` add a box of drafts (legislative concepts, LCs) to that page: by hand, every draft the House or Senate
Education committee posts that would do something specific about K-12 schools, citing its archived PDF
(`adr/20261230-1427-drafts-listed-by-hand-until-bills-arrive.md`). Delete the rows once the list has replaced the page.

- **Which bills:** those with a referral to Education or to Ways and Means' Education subcommittee, plus
  the bills in `analysis/bill_notes.csv`, plus the `include` rows of `tools/olis_bill_list.csv`, minus its `exclude` rows. Change that list
  on a PR, with a reason on each row, by the rule in RESEARCH.md ("Bills"). When a session report by the school boards and
  administrators associations (`orgs/osba-cosa/`) or the Department of Education (`ode/legislation/`) is archived, check the bills it
  names that aren't on the list. Only House and Senate bills are followed, not resolutions. To drop a bill the file already has, add an `exclude` row; deleting its `include`
  row makes the run fail, because a bill that disappears usually means the API's answer was incomplete.
- **Past the committee deadline:** applies once the session's `first-chamber-deadline-<year>` row in
  `analysis/data/budget_calendar.csv` is no longer `tentative` (the Legislature has adopted the dates).
- **On the site:** each push rebuilds the bills tracker (`/bills/`): the sessions, a list by step for each and a page per bill. A bill counts as
  school funding when its note in `analysis/bill_notes.csv` says `yes` or, with no note, when its summary names the State School Fund; a committee in the "Committee or sponsor" menu
  reads the bill's history for a referral there, not one planned for later.
- **Floor votes** are every roll call of the full House or Senate on a listed bill, motions included. A legislator's page shows
  their last yes or no on each bill itself (or that they were absent or excused, if they never voted), and leaves out votes on motions.
  The same table has each of their committee votes, and marks the bills they carried, read from "Carried by ..." in the history.
- **Vote explanations** are the documents legislators file to explain a vote. After the bills, the same Action rewrites
  `analysis/data/vote_explanations.json` (`tools/vote_explanations.py`) from
  [the Legislature's list](https://www.oregonlegislature.gov/pcive/forms/cc.aspx), for every bill in every session's file. A
  new one shows on its bill's page after that evening's push, and as a notice on the run. The tool can run at any hour, as it
  doesn't use the API. After adding a past session, run it on the same PR. A red run at "Fail if the vote explanations
  couldn't be refreshed" means the list didn't answer (the next run retries) or its page changed: compare `list_url` and
  the patterns in the tool with the page's source.
- **A note on a bill** (`analysis/bill_notes.csv`: mechanisms, school funding; RESEARCH.md, "Bills") needs its bill in the
  generated file first, or `make check` fails. For a bill that isn't there, add an `include` row to `tools/olis_bill_list.csv`
  and let the evening's run add it, or refresh a past session with `--session` on the same PR, then write the note.
- **Quotes on a bill's page** are the ones whose `bills` list in `analysis/people/quotes_all.jsonl` has the bill's id, such as
  `"bills": ["2025R1-SB141"]`. Add it when an official is clearly talking about that bill; the number alone isn't enough, since
  each session reuses numbers.
- **Our text on a bill** is only for the few funding bills that matter most, such as the State School Fund budget and bills our
  topic pages explain, added one at a time on a PR; every other bill shows the Legislature's summary. It is `analysis/bills/<session>-<bill>.md`, such as
  `2025R1-HB2953.md`: a `# short name`, `## In short`, `## What the bill does` and, if any, `## Related bills` (numbers on
  the same session's list, separated by commas). Cite it like any analysis file, from the bill's own text where we have it. Don't say where a live bill is: the page's
  status box does (STYLE.md, "Bills and proposals"). When the bill dies or is vetoed, put the text in the past ("would have"); the page
  changes its own heading.
- **Hours:** the tool runs only from 5 p.m. to 6 a.m. Pacific, when the API's use agreement allows a full refresh. A run
  that starts later leaves the file alone, with a warning on the run.
- **A past session:** `python3 tools/olis_bills.py --session 2026R1` pulls the session named, in the same hours, and
  leaves `watch/feeds.csv` and every other session's file alone. Pull it on a PR once: the daily refresh won't update
  it. Before the pull, add the session's `include` and `exclude` rows. The run fails, naming the bill,
  if one neither became law nor stopped: the clerks sometimes leave out the last entry (HB 3984 in 2025).
  Check the bill's page on the Legislature's site and ask the maintainer how to list it.
- **A red run** at "Fail if the bills' status couldn't be refreshed": the file is unchanged. The Refresh step's log names
  the cause: the API didn't answer (the next run retries), a bill is missing from its answer, the list of measures runs to a second page, or an action has wording
  the tool can't place. For new wording, add or widen a pattern in `tools/olis_action_stages.csv` (the site build reads it as JavaScript too, so no Python-only syntax such as `(?i)`), or the rule in
  `tools/olis_bills.py` if the pattern matched, with a test. "No seat in <session> for ..." means a sponsor, a voter or the member who carried a bill ("Carried by ..." in its history) isn't in
  `analysis/data/legislature/`: see the next section.

## Legislators and committees
Before the bills, the same Action refreshes the four files in `analysis/data/legislature/` (`tools/olis_people.py`,
`adr/20261229-1724-generated-data-and-notes-by-hand.md`): every legislator since 2023, the seat they held in each
session, the committees and who sits on them. Same hours, pushed to `main` without review, never edited by hand.

- **Someone new on the site** needs a row in `analysis/people/people_notes.csv` with `id` (the last part of their page's
  address, `oregonlegislature.gov/<id>`), `area`, roles and `source`. Leave `name`, `office`, `district`, `party` and
  `official_page` empty for a legislator: they come from the generated files. Anyone else quoted needs a row too, before the quote.
- **Every legislator gets a page** on the site with no row: seats, committees and bills come from the generated files.
- **A committee with a page** has a row in `analysis/committee_notes.csv`: its code in `committees.json`, the short name
  the site uses, what it does and the sources. A new one also needs the Legislature's wording for sending it a bill in
  `SENT_TO` (`site-11ty/src/_includes/archive/bills.js`): the build stops without it. When a session renames a committee
  or gives it a new code (the House calls its education committee P-12 Education from 2027), check its row, its
  `SENT_TO` wording and, for the committees on `/people/`, `DECIDING` in `pages/people.js`: under an old code the page
  stays on the last session that code had members.
- **A newly elected member** is in our notes with a name and office until the API lists them. Once a refresh adds them,
  `make check` warns ("so leave name, office ... empty"), and fails from the next regular session in an odd year: empty
  those cells on a PR. If their id in the API isn't the one in the notes, change it there, and in `positions.csv` and
  `proposals.csv`.
- **A member who resigns and is replaced** can stay on the session's list beside the new member. The site counts as former
  the one who has held the seat longer (`buildPeople` in `site-11ty/src/_includes/archive/data.js`).
- **A member who leaves during a session** disappears from the API's list for that session, though bills and committees
  still name them. The refresh keeps a seat it already had while a saved bill or a committee uses it, or while it's the
  person's only one. One it never had goes in `tools/olis_left_members.csv`, with the reason and where the seat comes
  from.
- **A red run** at "Fail if the legislators couldn't be refreshed": the files are unchanged, and the Refresh step's log
  names the cause: the API didn't answer (the next run retries), a committee or session listed before is missing from
  its answer, a committee member has no seat (add the row above), one id has two names, or one name has two ids (a
  member's address changed: fix the row in `tools/olis_left_members.csv`). One id with two names means a new member with
  no page address yet shares a last name with someone, or the API changed a name in some sessions only: it needs a
  change to `person_id`.

## Committee meetings on the timeline
The `olis-calendar` Action runs every evening, Pacific time (`tools/olis_calendar.py`,
`adr/20261218-1246-olis-calendar-action.md`), started the same way as `watch-sources`. It reads the Legislature's open data API for meetings from two weeks before that day on (to settle
early rows whose meeting has passed)
of the Ways and Means committee and its Education Subcommittee and the Senate and House Education committees, and
the revenue committees' forecast meetings. It archives each meeting's agenda (or, until the agenda is posted, the
meeting's record), writes a row per meeting in `analysis/timeline.md` cited to it, and opens or updates one PR from the branch `calendar/olis`.

- **Key or minor:** a row ends with `(minor: no K-12 funding item on the agenda)` unless an agenda item's title
  names funding, the formula, the Quality Education Model, reserves, a forecast or the Department of Education, or a
  budget (except in the full Ways and Means committee, which hears every agency's budget), or `analysis/bill_notes.csv`
  marks its bill as school funding. Check each call against the agenda before merging: delete the marker to make a row key, or
  write `(minor: <your reason>)`, in your own words and with no parentheses in the reason, to make one minor (a row carrying the tool's own wording is redecided each run). Later runs keep a row that's
  key on `main` key, and keep your own minor reason.
- **Before the agenda:** a scheduled meeting of the Ways and Means, Education Subcommittee or Education committees
  gets a row as soon as the Legislature lists it, ending `agenda not posted yet` and cited to the meeting's record
  from the API (`legislature/olis/<session>/meeting_<code>_<YYYY-MM-DD-HHMM>.json`). It counts as key until the
  agenda is posted; then the agenda's row replaces it and is called key or minor as above (your own
  `(minor: <reason>)` on an early row is kept). An early row whose meeting passed before the next run is settled on
  that run, up to two weeks back: replaced by the agenda's row, or dropped if the meeting was cancelled. In the 2025 session,
  meetings were posted a median of about five days ahead (`PostedDate`, which may be the latest revision).
- **Corrections:** each run rewrites the rows it wrote (`<committee> meets, <time>: ...`, cited only to agendas or
  meeting records) that are dated that day or later, and drops a meeting that was cancelled or moved. To keep your own wording, reword the start or add a citation: the row is then yours, and the tool
  neither rewrites it nor drops it if the meeting is cancelled. Each run rebuilds the branch from `main` (and pushes
  only when its rows changed), unless your commit is on top: then it leaves the branch alone until you merge, so
  merge an edited PR soon. A revised agenda is
  re-fetched by the weekly refresh on `main`.
- **Not automated:** Quality Education Commission meetings, interim legislative days and session deadlines are
  added by hand, as rows cited to their own sources.
- **Type:** every row the tool writes is a Public meeting (`adr/20261219-0110-timeline-event-types.md`). A type you
  set on one of its rows is kept.
- **Feeds:** the site builds `/timeline.ics` from key rows dated today or later, and `/meetings.ics` from those of
  them typed Public meeting, so a scheduled meeting is in both from the start and drops out if its agenda is minor.
- **A red run:** at the PR step, Actions can't open PRs in this repository (Settings > Actions > General > "Allow
  GitHub Actions to create and approve pull requests"); the branch is pushed, so a PR can be opened by hand. At the
  last step, an agenda failed to download: it stays queued (cited as pending on the PR) and the next run retries it.

## Things the fetcher can't do
- **Hearing video.** The Legislature's player (Invintus) has a download link for each hearing's MP3. Queue that
  link like any document, path `legislature/video/<date>_<committee>.mp3`, with the Meeting Materials link in the
  notes (the transcript's spelling hints come from it), and cite
  `[VID:legislature/video/<date>_<committee>@H:MM:SS]`. The fetcher uploads recordings to the `media-<year>` release
  instead of committing them, and records the download URL as `stored_at` in the manifest; the transcript is
  committed next to the path (`adr/20261208-0730-recordings-in-releases.md`). Run by hand, `fetch_sources.py` needs
  the `gh` CLI signed in to upload. The player's link isn't on any Legislature page the fetcher can read, so
  finding it is still a step for a person (watch digest, "New hearings").
  For a recording on YouTube (State Board meetings, press conferences), first check whose channel it is: from a news
  outlet's channel, keep only the transcript (`adr/20261219-2238-news-recordings-transcript-only.md`). The maintainer runs
  `python3 tools/save_youtube.py URL PATH TITLE DATE` on their Mac (needs `brew install yt-dlp ffmpeg deno` and
  `pipx install mlx-whisper`). It saves the audio as 32 kbps mono Opus (`PATH` ends in `.webm`), appends the
  manifest line and writes the transcript with mlx-whisper `whisper-large-v3-turbo`; it reports any stretch
  where Whisper repeated one line (the transcript has a gap there). Push to a `claude/**` branch: the
  `transcribe` Action skips files that already have a transcript.
- **Pages behind scripts or logins.** Save from a browser and add a manifest line by hand (url, fetched_at, sha256).
- **Email replies** to a question or records request sent for the archive. Archive an attachment (a contract, a
  report) as its original file. Archive the reply itself only when the analysis needs something it says and no
  other citable source says it; otherwise leave it out and name the reply in the manifest note of anything it
  came with. When you do archive one, save it as `sources/<agency or district folder>/correspondence/<date>_<slug>.txt`:
  the header lines (sender, cc, subject, date), the body and the signature's name and titles, verbatim, then the
  quoted message it answers (its headers and body), so the answer reads against the question as sent. Leave out
  email addresses of members of the public (the maintainer's included), phone numbers, links and notices a mail
  system added; join line breaks from a PDF print and say so. Add a manifest line by hand
  (`url` empty, `fetched_at` when the reply arrived) with notes saying what was asked, what was left out and any
  formatting changes. Why:
  `adr/20261124-1755-agency-email-replies-as-text.md`.
- **News.** Don't archive articles. Add a record to `sources/news/index.jsonl`: id `NEWS-YYYYMMDD-outlet-N`, date,
  outlet, title, url, a summary in your own words, key facts, and at most short quotes (< 25 words). To correct
  a record, recheck it against the article and add a dated `note` saying what changed (`.claude/rules/sources.md` rule 6).

## OCR
After each fetch, `tools/ocr_pdfs.py` looks at every archived PDF without a `<file>.pdf.ocr.txt`. Pages that have an
image and under 200 characters of extractable text (slides whose tables and charts are pictures, scans) are OCR'd
with tesseract. It writes `<file>.pdf.ocr.txt`: the `.txt` text with each OCR'd page's OCR text added below a
`--- OCR of this page ...` line, so page numbers and exact text stay the same. `tools/doc.py`, `tools/search.py` and
the citation check read it in place of the `.txt`. OCR misreads characters and numbers: check the PDF page before
quoting or copying a figure from below that line. To redo a file, delete its `.ocr.txt` and rerun fetch-sources.
A page with more text than that but a chart as a picture isn't OCR'd; look at the PDF page for those.

## Transcripts
The **transcribe** Action runs on pushes to `main` and `claude/**` that add audio/video under `sources/` or change
the manifest (fetch-sources adds a manifest line for each recording it uploads to a release, and the Action
downloads it from `stored_at`). For each media file without one, it writes a machine transcript next
to it, `<file>.txt` (e.g. `x.mp4.txt`), one `H:MM:SS text` line per segment, and commits it. It never touches
the media file or an existing transcript; delete the transcript and rerun to redo it. For files added before
the Action existed, or a push it missed: Actions → transcribe → Run workflow (on the branch that has the files).
It uses faster-whisper `large-v3-turbo` on CPU: 4.9x real time on a test recording, but 2x on the 2-hour Dec. 1, 2026
hearing (64 minutes), so allow about 1.5 hours per 3-hour hearing. Each recording gets its own job, up to 10 at
once (a job ends at 6 hours), and one job commits all the transcripts. For a hearing (a queue row whose notes give its
Meeting Materials link), `tools/hearing_prompt.py` gives the model spelling hints: the committee's members, the
speakers on the agenda, the documents' submitters and staff, from the Legislature's open data. The transcript's
second line lists them. They go in as faster-whisper `hotwords` with `condition_on_previous_text` off: with it on,
the model looped on "Thank you." and dropped most of each hearing (Dec. 8, 2026 test). Lines are then whole
sentences, so timestamps are every 10 to 30 seconds. Transcripts are machine-made: verify every quote by listening at the timestamp before citing it.

## Checking a quote against a recording
The transcript finds the moment; a person who listens confirms the quote. A session that can't listen asks the
maintainer (in the session, or in a `needs-human` issue) and gives them:
- **A link to the moment.** For YouTube, the manifest's `url` with `t=<seconds>` added (`?t=` or `&t=`), about
  20 seconds before the quote so the lead-in is heard: 2:28:47 → `https://youtu.be/geKi7gkUryU?t=8907`. Adding
  `t=` to an archived URL is fine; it's not a guessed link. For other recordings, the `H:MM:SS`.
- **A link to where someone else names the speaker right after they speak**, to compare the voice. Meeting
  protocol helps: speakers address the chair, then whoever asked, so a reply that names only the chair ("Chair
  Scurlock, thank you for the question") means the chair just spoke, and a member who opens with "Thank you, Chair
  Scurlock" was just called on by the chair. Search the transcript for the name and its misspellings. A roll call
  gives one word of their voice, so use it only as a backup.
- **What to confirm:** the exact words, including where the sentence ends (check them against any news or
  advocacy version too); who is speaking, and the evidence (named aloud, chairing the vote, same voice); the second
  the quoted words begin, read off the player, which goes in the citation (Whisper's line times are a few seconds
  off); and any outcome the analysis states, such as a vote.
- **Names:** spell them from an archived roster or document (Board Actions, a member page), not from the
  transcript or by ear. On the May 21, 2026 State Board recording Whisper wrote "Sherlock" and "Skirlock" for
  Chair Scurlock, and Director Wofford was heard as "Walker" (an ODE staff member presenting that day).
Put the evidence in the quote's `context` and `confidence`, and say in the PR who listened.

## After adding sources
- Update `analysis/` and swap NEWS citations for SRC ones where a primary document now exists.
- `make check` must pass (CI's check job runs the same targets; `make` lists them all).
- If a data file or derive script changed, run `make derive` and commit `analysis/derived/`; CI reruns
  them and fails if the output differs.
- To see the pages as readers will: `make serve` (http://localhost:8080). CI runs
  the same build on every PR; it fails on a broken internal link, a link or import of a file that isn't in `src/assets/`, a link to a `#section` the page has no id for, a formula calculator column with no description (or a description with no column), an unknown `[[id]]`, invalid HTML or an
  accessibility error in the built pages (html-validate), or a WCAG A or AA violation axe-core finds in Chromium on
  the pages or the calculator's states (`make a11y`).

## Reader messages
Messages from the form on `/feedback/` arrive by email and stay in the maintainer's Tally account. The page promises
they're deleted from Tally after 90 days, and the free plan can't do that on its own, so once a month the maintainer
deletes the older ones there (the form's **Submissions** tab). Keep the form's "save for later" setting off: it leaves an
unsent message and email address in the browser for the next person on a shared computer. Why Tally:
`adr/20261230-1716-tally-form-for-reader-messages.md`.

## Search misses
Research PRs list queries that missed a page the agent then found another way (`fos-work-issue` steps/pr.md,
item 8). Once a month, or after about 10 new misses, turn them into eval questions:
1. `gh api 'repos/pietvanzoen/oregon-ed-trail/pulls?state=closed&per_page=100&page=1' > /tmp/prs.json` (add
   `page=2` and so on for older PRs), then `python3 tools/search_misses.py /tmp/prs.json > /tmp/misses.csv`.
2. A row with a `rank_now` is found now: skip it. For each row without one, read the gold page and add a row to
   `tools/tests/search_eval/questions.csv`: the next `q` id, the query as `question`, the answer the page states,
   the gold, and origin `log`. Skip a miss whose page doesn't answer the query.
3. Group the new rows by why search misses them (a table with no headers, a spreadsheet, a long HTML page, wording
   the page doesn't use) and open or update an issue for the most common cause (#431 holds the known ones).
4. `python3 tools/eval_search.py --write-baseline` and open a PR with the rows and the baseline. A later search PR
   that fixes the cause shows it in the eval, and CI keeps it fixed.
