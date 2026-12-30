---
paths:
  - "analysis/**"
---
# Rules for `analysis/` (moved from CLAUDE.md; rule numbers kept)

Contents: rules 2 (citations), 3 (quotes), 4 (sources, calculations and inference kept apart; the topic-file layout), 5 (advocacy), 8 (structured files), 10 (independent review), 11 (glossary); Key files.

2. `analysis/` is derived. Every factual claim carries a citation, with one exception: front matter (rule 4: a
   topic's or guide's `summary`, `description` and `title`, a guide's `menu`, a profile's `description` and `title`) has no citations, and every
   sentence in it restates a cited line further down the same page:
   - Archived file: `[SRC:<path under sources/> p.<page>]` (page = PDF page; `.pdf.txt` separates pages with \f).
     Omit `p.` for HTML pages, and for a claim about a whole PDF ("mentions no charter bill"). Path conventions: `.claude/rules/sources.md`.
   - Hearing or meeting video/audio: `[VID:<path under sources/ without extension>@H:MM:SS]`. The `transcribe`
     Action writes a machine transcript next to each media file (`<file>.mp4.txt`, lines `H:MM:SS text`);
     `tools/search.py` searches it and returns `[VID:...@H:MM:SS]` hits.
   - News: `[NEWS:<id from sources/news/index.jsonl>]`
   - PPS documents are archived here under `sources/districts/pps/` and cited as `[SRC:...]`, fetched from PPS's own
     URLs (the PPS archive, timaelliott/save-our-schools, lists them in its manifests). Never copy that repo's files.
     Older `[PPSARCH:<that repo's own tag>]` citations stay valid until the document is archived here, then switch to
     SRC. Why: `adr/20261202-2103-pps-documents-archived-here.md`.
   - Our own calculation: `[DER:<topic>/<id>]`, a row in `analysis/derived/<topic>.csv`. It is not a source: the
     number next to it must match the row's value at the precision shown, and the row names its inputs.
   - A queued source that hasn't been fetched yet may be cited by its planned path; `tools/check_citations.py`
     reports it as pending. Replace NEWS citations with SRC citations once the primary document is archived.
3. Quotes must be verbatim from the source. Keep them short (1–3 sentences). Never invent or "smooth" a quote.
   For transcripts, give speaker attribution with evidence and `confidence: high | medium | low`; don't use low.
   Machine transcripts (Whisper) mishear words and names: listen to the recording at that timestamp and quote
   what was said, never the transcript text unchecked. If you can't listen, don't quote; paraphrase as unverified, or
   ask the maintainer to listen (RUNBOOK, "Checking a quote against a recording": a timestamped link and what to confirm).
   OCR text (below a `--- OCR of this page` line in `<file>.pdf.ocr.txt`) misreads too: check the PDF page.
4. Keep separate what sources state (documents and what people said), what we calculated, and our own inference.
   - Topic files (`analysis/topics/*.md`) start with front matter: a `summary`, shown on the site as "In short":
     two or three plain sentences, about 35 words, at most 25 a sentence (`STYLE.md`, "In short"); a `description` for search results and link previews
     (one plain sentence, at most 160 characters); a `title` when the H1 is over 55 characters (the browser tab
     and search results; at most 55); and a `group`, the question it sits under on the site's topic list: `How much`,
     `How it's shared` or `What it buys` (`adr/20261210-2250-list-pages-grouped-and-jump-links.md`). A part page also names its overview page in `parent` (same group; the overview has no parent of its own), and an overview page may set `order`, a whole number, for its place in its group on the topic list (`adr/20261213-2348-overview-and-part-topic-pages.md`). `tools/check_citations.py` and the site build enforce the required keys, both lengths, a summary's sentence count and length, the group's value, and `parent` and `order`. Person profiles (`analysis/people/<id>.md`) hold a `description` and may hold
     a `title`; people keep factual cards from `people_notes.csv` and `analysis/data/legislature/`, never a summary. Guides (`analysis/guides/<slug>.md`) hold
     a `summary`, a `description`, `menu` (one short line under the guide's name in the header menu), an optional `title` and `topics`, the ordered list of topics whose pages their steps
     are built from (below). Write each text as `key: >` with indented
     lines. Like the summary, a description or title carries no citations and says nothing the cited lines below
     don't. Only `key: value`, folded `>` and a block list (`key:` then `  - item` lines) are read (no YAML library),
     and no other file in `analysis/` has front matter. Why: `adr/20261124-0555-topic-summaries-in-front-matter.md`, `adr/20261124-1751-page-titles-and-descriptions-in-front-matter.md`. The H1
     comes right after it.
   - Topic files have three sections, in this order: `## Analysis` (our interpretation;
     no "Analysis:" label needed; first, so the page leads with it, and it reads on its own), `## What the sources say` (only statements a cited source makes; every line cited; no inference) and
     `## Derived figures` (a table of our sums, shares and estimates, each with its `[DER:...]` tag). Why:
     `adr/20261122-2302-analysis-first-in-topic-files.md`. In `## Analysis` each source fact carries the same tag
     its cited line in `## What the sources say` uses, right after the fact, and our own figures carry `[DER:…]`;
     every fact the analysis states must also have a cited line there. Our inference carries no source tag. No
     "Sources:" lines or "(see … below)" pointers. Why: `adr/20261205-2215-analysis-cites-sources-inline.md`. Inside `## Analysis`, `###` subheadings, paragraph length
     and lists follow `STYLE.md`, "Analysis sections a reader can scan", its length and what stays in it follow `STYLE.md`, "Length", and what it opens with follows `STYLE.md`, "A topic page's opening". A total the document prints itself is a source fact; it's derived only when we do the adding.
     Plain unit rescaling ($1,271M as $1.271 billion) is allowed under sources.
   - Every calculated value lives in `analysis/derived/<topic>.csv`, written only by `tools/derive_<topic>.py`
     (one plain script per topic, no shared library). Columns: `id, value, unit, kind, label, method, inputs,
     assumptions`; `kind` is `derived` (plain arithmetic) or `est` (rests on assumptions, listed). A constant the
     script copies from a source carries its citation in a comment. `analysis/data/*.csv` holds only values
     copied from sources, or sums of figures one source prints in parts for the same row, written by a tested
     `tools/parse_<name>.py` that names the sum in its docstring.
   - Charts and diagrams are visuals, `analysis/visuals/<id>.json`, embedded with `<!-- site: visual <id> -->`.
     A visual holds no numbers of its own: a bar points to a row (`data/<file>/<id>`, by the data file's `id`
     column, or `derived/<topic>/<id>`; a bar reads the visual's `column` unless it names its own `column`), and a value we calculate gets a derive row first. Every note, diagram box
     and arrow carries its own citation; a path no archived source confirms is marked `open` (with why) or left
     out, and the maintainer chooses which. A visual's title is at most 120
     characters and keeps to one finding; `make check` warns past that (`adr/20261226-1949-chart-titles-120-characters.md`). A bar chart shows one comparison at a glance: a title, a unit line,
     and for each bar a label that says what kind of figure it is (adopted, recommendation, estimate) and its value
     (when every bar is the same kind, the unit line says it once instead);
     colour is never the only way to tell bars apart. Its bars sit in `bars`; a bar may take a `style` (`budgeted`,
     `proposed`, `estimate`, `broad`, `added`, which mean something, and `part-1` to `part-4`, which only tell a
     stacked bar's parts apart), `parts` (each a row; they add up to the bar's row, or the bar has no `ref`, for a stacked bar with no
     printed total: its parts are shown without a total) and a cited `note`. `broad`, `added` and the part styles are
     only for a chart with a stacked bar. In any other the label sits on its bar, and a value leaves out a unit that is a
     word ("billion", "students") when the `subtitle` names it ("Billions of dollars"). No panels,
     lines, annotations or key: our figures go in the page's text. A bar's `note` says who produced the figure, its status
     and what it measures. Background (a report's line name, a finding about the estimate, a
     pointer to another chart) is a chart-level note;
     a fact goes in one or the other, never both. Text never types a figure: `{data/<file>/<id>}` or
     `{derived/<topic>/<id>}` (or `{data/<file>/<id>:<column>}`) is filled from the row. A note may link to a heading in a topic or profile,
     `[text](topics/<file>.md#<heading-id>)`. Under the chart, one section is both its notes and its text
     version: each bar's label, value and note, then the chart-level notes (a
     stacked bar's parts are listed under it). Embedded in a page it's collapsed and
     without citations, and text around the chart needn't repeat it; on the chart's own page it's open and cited. Why: `adr/20261125-0411-visuals-as-derived-entities.md`,
     `adr/20261202-2144-simpler-bar-charts.md`,
     `adr/20261226-0142-labels-on-the-bars.md`. A share of a whole is a pie (`kind: pie`): one or two `groups`
     (the inner ring, each a row) of one to five `slices` (the outer ring, each a row), and an optional `total`;
     slices add up to their group and groups to the total. A table beside it names each group and slice with its
     value and, if it has a `share` (a derived row), its percentage of the total (its key and text version); notes sit under it. Why: `adr/20261204-1509-pie-charts-with-our-own-css.md`.
     The same split compared across periods, or set beside another split on the same page, is a 100% stacked bar
     instead: one bar per period with no `ref`, two to four `parts` styled `part-1` to `part-4`, each a row (two pies
     side by side compare badly, and slices near 5% are hard to read). So is a split whose parts follow an order the
     reader needs, such as a threshold and what falls past it (the special education weight: under the 11% cap, then
     waiver, then none); one bar is fine. A part may take a `share` (a derived row, printed in brackets after its
     value), which needs the bar's `ref` and is checked as a pie slice's share. Two splits of different wholes go in separate
     charts, so a shared part style never implies they're the same money. Why: `adr/20261204-0600-stacked-bar-parts.md`.
     A trend over time is a line chart (`kind: line`): `x` labels (at least 3), an `x_label`, and one to four `series`,
     each a `label` (at most 24 characters, shown at the line's end) and one `points` entry per x label, a row or `null`
     where the source has no usable figure; a series with a `null` needs a cited `gap` note. An optional `table_columns` list (at most four, each shaped like a series) adds columns to the text version's table without drawing them, for the parts of a line that sums several rows; an optional `table_group` (at most 40 characters) heads them. An optional `alt_view` (a `label`, optional `subtitle` and its own one to four `series`) is a second view of the same chart behind a switch, on the same scale, when one view alone would mislead (salaries before and after inflation); a `view_label` names the first view, both labels at most 24 characters. The axis starts at $0. An optional
     `markers` list (at most three) marks dated events: each an `x` label, a `label` of at most 28 characters and a cited
     `note`; the site draws a dashed line there and lists the markers in the text version. Under
     it, a table of every value is the text version, then the gap notes and chart notes. Why: `adr/20261205-1430-line-charts.md`, `adr/20261206-2223-line-chart-event-markers.md`, `adr/20261217-1818-line-chart-table-columns.md`, `adr/20261219-1346-line-chart-two-views.md`. A worked example is `kind: steps`: numbered steps, each an equation, the example's calculation table (one labelled operation per row, `result` and `final` rows in bold, `pending` with why a figure is missing) and cited notes, plus an optional reference `table` collapsed under the steps; figures are `{data/...}` refs in the row's own `unit`, with `|<spec>` for display (`|4` decimals, `|M2` millions, `|#` no unit), and labels and cells type no digits. Why: `adr/20261205-0547-worked-example-steps-from-data-rows.md`.
     A rule's conditions are `kind: conditions`: `groups` in file order, joined by "and", each `mode: all` ("All of these")
     or `mode: any` ("At least one of these", at least 2 boxes, joined by "or"); a box has a `label` and a `cite` or
     `open`, and may hold `items` (at least 2, each a `label` and a `cite` or `open`, shown as "One of:"), a cited `note` (one line under the card's label and items), an `icon` from `icons.js` and `seats` (a
     `total` and a `needed` row ref: a seat grid with its "36 of 60 members, if every seat is filled" line and its
     `aria-label` generated from them); an optional `result` is cited too and may carry an `icon`. Labels type no digits; `seats.total` is a data row with a `chamber`; no `notes`.
     The title states the takeaway, "all" and "any" show in the heading words (a dashed border means `open` only), colours
     are neutral and a seat grid shows a threshold (key "Votes needed (not any party's seats)"), never a party's seats. The sentence next to an
     embedded one states the rule with its citation. Why: `adr/20261212-0739-conditions-visuals.md`.
     Dated steps are `kind: calendar`: `from` and `to` months, one to six `lanes` (a `label` of at most 24 characters and
     `events`), each event a data row with `event`, `start`, an optional `end` and a `status` (`happened`, `set by law`,
     `tentative`, `expected`; only an `expected` span may give months alone), and an optional `rule`, one of its one-day
     events, drawn as a dashed line across every lane. Notes are cited. The list of events by date is the text version
     and replaces the plot on phones. Why: `adr/20261215-0649-calendar-visuals.md`.
     Money moving between budget accounts is `kind: sankey` (a cash flow diagram): a `column` and the unit `$M` (every row too), `nodes` (a `label`
     with no digits and a `col`, 0 for sources) and `links`, each a row from a node to one in a later column; band widths
     are to one scale (the thinnest drawn as hairlines) and a node that money passes through takes in what it sends out (to within half a unit of each figure's last digit),
     so the figures that meet at a node come from one budget stage. Optional `streams` (up to five, id and label) colour
     each band by its source node's `stream`, named in a key. The table of links is the text version. Why: `adr/20261216-2324-sankey-visuals.md`.
     How a figure is spread across districts is `kind: strip`: `districts` names a data file (`district`, `county`), and each
     of its rows is one dot, placed by the derived row `value` plus `_<id>` and sized by the file's `size` column. The row
     `value` itself is the state average, drawn as a line. `size_label` and `value_label` head the table of every district,
     which is the text version, and label each dot's note (keep them short: the note doesn't wrap); the unit is `$`. The scale is set from the data: it needn't start at $0 (dots are read by position), and
     about the highest 5% sit on its edge, named under the plot. The notes cite the documents the figures come from.
     Why: `adr/20261226-1117-strip-charts-one-dot-per-district.md`.
     Before review, check a new or changed visual, rendered at desktop and phone widths, against the checklist in
     `fos-work-issue/reviewers/visuals.md`; a visuals reviewer runs the same checks. Why: `adr/20261217-0619-visuals-reviewer-and-checklist.md`.
   - Guides walk through topics in order: one `##` section per step, written in our own words and cited like any
     analysis, each step linking the topic page it's built from. `topics` lists those topics in step order. A guide
     adds no claims its citations don't support and embeds visuals by id. `check_citations.py` warns when a step's
     dollar amount or percentage isn't on its topic page, and in a PR when a listed topic changes but the guide
     doesn't. A `<!-- site: summary <slug> -->` marker is an error. Why: `adr/20261205-2242-guides-write-their-own-step-text.md`.
   - Outside `topics/`, our figures go in their own sentences, marked "our sum" or "our estimate" with
     the DER tag; inference elsewhere starts its own paragraph or list item with "Analysis:". The site shows that
     marker, and a topic's `## Analysis` section, as "Our analysis"; files keep "Analysis:" (#167).
5. Advocacy documents (`orgs/`, district press materials) are labeled as that group's claims or estimates.
8\. Prefer structured outputs (CSV/JSONL) alongside readable Markdown. Every CSV row has a `source` column, except
   `analysis/derived/*.csv`, whose rows name their `inputs`, and `analysis/updates.csv`, whose rows name their PR. In `analysis/positions.csv` a new stance gets a new
   row; a wrong row is corrected in place, and the PR says what changed and why. Every row has a `venue`
   (RESEARCH.md, `positions.csv`). Why: `adr/20261201-0646-positions-corrected-in-place.md`. Stances and proposals go in
   `positions.csv` and `proposals.csv`. A topic page never has a section or list of who holds which stance (Our analysis
   gives one sentence on where they stand at most; `make check` warns on a heading or bold-lead bullet that names
   positions or stances). It may have a section that explains what bills and proposals would change (`STYLE.md`, "Bills
   and proposals"). Each topic page lists the rows on its `mechanisms` in a generated "Positions on record" card
   (`adr/20261220-1241-topic-positions-from-the-csvs.md`), and the tracked bills on them (`bill_notes.csv`) in a "Bills" card.
10\. **Independent fact-check before a PR is ready.** When a session adds research (new or changed files in
    `analysis/`, new news records, new quotes), it starts a separate fact-checker agent before asking for a merge.
    The fact-checker starts fresh: it gets the branch, the rule files its prompt names and a neutral checklist, not the session's reasoning
    or notes on what's uncertain. It reports only (no edits, pushes or GitHub comments). A second fresh reviewer checks consistency with the rest of the archive and
    fairness of framing, and a third checks clarity against `STYLE.md`
    (`.claude/plugins/fund-oregon-schools/skills/fos-work-issue/reviewers/`). When a topic's `## Analysis` changes,
    a page editor reads the whole page against `STYLE.md`, "A topic page's opening", "Length", "Bills and proposals" and "Status sections", before the three (how often: `steps/review.md`). Checklist: every quote verbatim,
    correctly attributed and on the cited page; every factual sentence supported by its citation without
    overstatement; news summaries in own words, quotes under 25 words; nothing in the wrong section (an inference
    among source facts, or a calculation shown as a source figure instead of a DER row), "Analysis:" kept apart from
    fact, and nothing unfair to a named official; derived figures match their method and inputs; uncited claims;
    both tool checks pass. Reviews run in up to three rounds: all three reviewers on every change, then up to two
    rounds limited to the lines changed by substantive fixes, with only the reviewers whose findings led to them
    (`fos-work-issue/steps/review.md`). Claims resting on queued, unfetched sources are
    reported as "verify after fetch", not guessed. The session verifies each finding against the source before fixing
    it, and the PR description says what the fact-check found and what changed.
11\. **Glossary.** When analysis uses an abbreviation or term of art that isn't in `analysis/glossary.csv`, add a
    row (cited, like everything else). Every row gets a short plain-text `tooltip` that says what it is, drawn from its
    definition (a short form's, like GRB, from its full-name row), without opening with the term or full name its card and list title already show ("The student count the
    formula is built on", not "ADM: average daily membership, …"; short enough that "Full name (ACRONYM): " and it fit the 160-character search snippet; `check_citations.py`
    enforces all three). It's the line under the
    term on the Glossary page and in its preview card, shown on the
    first use on each page of the acronym or its full name (a term of art matched in any case), which links to the term's page;
    every row gets its own page under Glossary, and every page that uses it lists it
    under "Terms on this page". A word this site gives its own meaning (baseline, benchmark, proposal) is `kind: label`:
    listed and linked from "Terms on this page", but not linked in running text. Don't use one abbreviation for two things: OEA is the
    Office of Economic Analysis, so write out "Oregon Education Association".
12\. **Baselines and benchmarks.** State a proposal's amount or effect against its mechanism's baseline
    (`analysis/mechanisms.csv`; RESEARCH.md, "How neutrality is kept"): in reader text, "if nothing changes" and name
    the measure (current service level, current law, no draw). Label a benchmark as a benchmark, never as a baseline;
    the Quality Education Model's estimates are compared with each other, not with the current service level. Treat
    every proposal on a mechanism the same way: the same baseline, the strongest case for and against it on record,
    and the same questions.

## Key files
- `analysis/people/<slug>.md` — profiles: a takeaway and our analysis, dated and cited. It opens with a takeaway for a
  parent: one or two sentences on what the record means for school funding, from reading its parts together. Write only what the page's
  card, positions, quotes, committees, bills and votes don't already show; with nothing to add, there's no profile. A
  legislator's profile has no hand-written list of what they did, because it would look complete and isn't; the generated sections cover
  that. The governor's has one, since the Legislature's data doesn't cover a governor
- `analysis/people/quotes_all.jsonl` — what they said, word for word, and the only place a new quote goes: people, topic and bill pages show it from here, by `person`, `mechanisms` and `bills` (`RESEARCH.md`, "`quotes_all.jsonl`")
- `analysis/mechanisms.csv`, `proposals.csv`, `bill_notes.csv`, `positions.csv` — the model (mechanisms with baselines, proposals with formality, our notes on bills (which mechanisms, and whether it's school funding), dated stances keyed to mechanisms; `RESEARCH.md`, "The model"). Open questions are research issues on GitHub, not files
- `analysis/people/people_notes.csv` — everyone with a role in the budget (`id` used by proposals and positions): area, roles and source, by hand. `name`, `office`, `district`, `party` and `official_page` are only for people the Legislature's API doesn't have; `make check` fails if a legislator's row fills them (and only warns in the two years they're first listed)
- `analysis/committee_notes.csv` — the committees with a page (`/committees/<name>/`): code in `committees.json`, short name, what it does and source, by hand
- `analysis/data/legislature/*.json` — every legislator since 2023 (`people`), their seat in each session (`legislative_memberships`), the `committees` and who sits on them (`committee_memberships`), written daily by `tools/olis_people.py` (never by hand; RUNBOOK, "Legislators and committees"). A sponsor or voter's label ("Rep Smith G") needs its session: it can be another person in another one. Cite an archived source for a person, not these files
- `analysis/data/*.csv` — SSF history, QEM gap, forecasts, reserves: values copied from sources only (or same-row sums, above)
- `analysis/data/bills/<session>.json` — each education bill of that session: where it stands, its sponsors, its committee and floor votes, written daily by `tools/olis_bills.py` (never by hand). Its status, steps and committee are our reading of the Legislature's history entries: cite an archived source for a bill, not this file
- `analysis/data/vote_explanations.json` — the documents legislators filed to explain a vote on those bills: who, when and the link, written daily by `tools/vote_explanations.py` (never by hand). To quote or cite one, archive it first
- `analysis/data/bill_drafts.csv` — drafts of bills (LCs) for a session with no bills yet, by hand, shown on its page in the bills tracker (RUNBOOK, "Bill status")
- `analysis/bills/<session>-<bill>.md` — our cited text on one of the few funding bills that matter most, shown on its page in the bills tracker (RUNBOOK, "Bill status")
- `analysis/derived/<topic>.csv` — every value we calculated, written by `tools/derive_<topic>.py` (never by hand)
- `analysis/visuals/<id>.json` — charts (`kind: bars`, `kind: pie`, `kind: line`, `kind: calendar` for dated steps, `kind: sankey` for money between accounts and `kind: strip` for a spread across districts, drawn with the site's own CSS) and diagrams (`kind: flow`, where a box may carry an `icon` from `icons.js` and a cited `stop`, a line inside it on where a path can end, and an arrow into another row a short `tag` (20 characters at most) naming its branch, drawn beside its head (`adr/20261224-1741-flow-stop-lines.md`); a flow or worked example is titled by the process it shows ("How a bill becomes law"), and the other kinds by their takeaway; `kind: steps` for a worked example; `kind: conditions` for a rule's all/any conditions): each
  has its own page at `/visuals/<id>/` with a generated text version, its notes and its sources (all listed at
  `/visuals/`); `id` columns in
  `analysis/data/*.csv` exist for the rows visuals point to
- `analysis/topics/<topic>.md` — topic files: `summary`, `description`, `group` (and `title` if the H1 is long; `parent` on a part page, `order` optionally on an overview page) in front matter, then the three sections; each is published on the website automatically
- `analysis/guides/<slug>.md` — guides: `summary`, `description`, `menu`, `topics` in front matter, then one section per
  step, written in our own words, cited and linking its topic page; published at `/guides/<slug>/`
- `analysis/glossary.csv` — abbreviations and terms: full name, hover tooltip, cited definition, and `topics` (optional:
  the topic pages that explain it, `;`-separated, main one first, shown under Read more on its page)
- `analysis/START.md` (home page), `analysis/timeline.md` (one table in date order; a row whose event ends with
  `(minor: <reason>)` (no parentheses in the reason) is minor, the rest are key: `adr/20261218-1246-olis-calendar-action.md`.
  An event longer than about 150 characters opens with its headline in bold when its first words read alone as what
  happened (`**Gov. Tina Kotek releases her 2027-29 recommended budget**, with …`); the home page's Coming up box and
  the calendar feeds use them as the event's title (`adr/20261219-1254-timeline-headlines.md`). Rows that
  `tools/olis_calendar.py` writes get no headline: bolding one makes it the maintainer's row, which the tool stops
  updating; the card cuts them at three lines.
  Each row has one Type (`adr/20261219-0110-timeline-event-types.md`). Ask in this order and take the first yes:
  1. **Public meeting:** a legislative committee meeting on a set date, from when it's scheduled (the agenda says
     whether it takes testimony; other public bodies' meetings, such as the Quality Education Commission's, are Key dates)?
  2. **Money:** an amount for schools set, passed, proposed by the governor or forecast (budgets, budget bills,
     forecasts, pension rates, the district estimate)?
  3. **Rules for schools:** a law, executive order or State Board rule that changes what schools must do?
  4. **Districts:** a school district acting or asking (its board, superintendent, a request to the state; a district
     leader's change of role too)?
  5. **Leadership:** someone takes, loses or leaves a state or legislative role that decides school money (election,
     primary, appointment, nomination, committee assignments, resignation)?
  6. **Statements:** an official says something without deciding it (a quote, platform, reaction to a forecast, a
     proposal that isn't a bill yet)?
  7. **Key dates:** anything else on a fixed date (session dates, deadlines, reports released, informational meetings).
  A request for money that changes nothing yet is not Money: a district's ask is Districts, a legislator's idea is Statements)
- `analysis/updates.csv` — What's new for readers (`date, text, page, pr, kind`; `page` names every page the change
  is on, split by `;`, and both What's new and the home page's cards link them: `adr/20261227-1829-whats-new-links-every-page.md`; `kind` is `correction`,
  `research` or `site`: `adr/20261124-2210-whats-new-kinds.md`; the site shows it newest first with site changes
  last, the overview the latest three that aren't `site`). A PR that changes reader-facing files must add a row with its number (CI checks;
  label `no-update` to waive). CI also fails a PR that drops a citation from every topic page (`check_citations.py
  --kept`; the maintainer labels `drops-citation` to waive, when the citation was wrong). The maintainers' record is the PR description
