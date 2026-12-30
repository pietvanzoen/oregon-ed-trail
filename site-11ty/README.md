# The website (oregonedtrail.org)

Eleventy builds every page from the archive's own files: `analysis/` and `sources/`, plus two hand-written pages,
`website/about.md` and `website/feedback.md` (the feedback form). Nothing here repeats the research. Why Eleventy: `adr/20261124-0837-site-built-with-eleventy.md`.

    cd site-11ty && npm ci && npx eleventy --serve      # http://localhost:8080
    PREVIEW=1 npx eleventy                              # relative links, for hosting from any folder

- `src/_data/archive.js` is the only data file; it runs `build(load())` from `src/_includes/archive/`, which turns the files into pages: citation pills, "Our analysis" boxes (the files' "Analysis:"
  marker), backticked file references as links, first-mention links to people and dotted links from glossary terms to their pages, backlinks,
  generated person pages (one for every legislator since 2023 and everyone else in `people_notes.csv`, joined by `buildPeople` in `data.js`; a stub without a profile; with each person's positions and proposals from the
  model CSVs and their quotes), the list pages (numbers, quotes, timeline, sources, What's new, glossary) and `noindex` stubs for the retired
  `/decisions/`, `/questions/` and `/promises/` and for the old addresses of the bill tracker, `/tools/bills/`, and of the list of people, `/who-decides/`.
- `src/_includes/archive/` holds the build's modules (outside `_data/`, where every `.js` file becomes a data key):
  `load.js` is the only module that reads files, runs `git` (one `git log` for every "Last updated" date) or reads
  the clock; `data.js` (`buildIndex`) indexes what it returns (and `parseGitLog`/`findNewestDate` turn its git log into dates) and `entities.js` (`buildRegistry`) builds the entities from that, so every other module is a function of the one `ctx` they make (`build(archive)` in `build.js`); `format.js` formats dates and numbers (one `formatAmount` for money) and holds `TAG_RE` and `escapeRegex`, `entities.js` also holds `LINKS`, the files with a page of their own and the pages with no file that a row of `updates.csv` can name, `updates.js` turns such a row's pages into links for `/updates/` and the home page, `cite.js` builds citation cards, `timeline.js` reads `timeline.md`'s rows (key or minor, typed, with a bold headline or none) and builds the calendar feeds `/timeline.ics` and `/meetings.ics`, `visuals/` draws each kind
  of visual (`visuals/layout.js` places the marks and labels as toPlainText numbers; the renderers turn them into markup), `page.js` is the `Page` class and its Markdown rendering, `pages/*.js` build each kind of page,
  `finish.js` adds backlinks, side boxes and "Last updated", and `build.js` runs them in order. A page builder that needs a file that isn't a page (the calculator's CSV, the timeline's `/timeline.ics` and `/meetings.ics`) pushes `{ path, text }` onto `ctx.files` (set up in `data.js`, passed on by `build.js`), and `src/files.11ty.js` writes each one (`adr/20261218-0636-build-written-files.md`).
  `src/assets/html.js` holds the HTML escaping and table wrappers, which page scripts import too (`search.js` and
  `calculator.js` load as modules). The page scripts that hold logic load as modules and are thin shells over tested cores: `card.js` over `card-core.js`, `search.js` over `search-core.js` (which also holds the search kinds the build uses) and `list-filter.js` and `quotes.js` over `list-core.js` and `bills.js`, `bill-search.js` (the search above a person's or committee's bills and above a legislator's votes) and `people.js` over `bill-filter-core.js`, each tested in `test/<core>.test.js`, and `calculator.js` over `calculator-results.js`, `calculator-view.js` (tested in `test/calculator-core.test.js`), `calculator-csv.js` (the calculation's CSV, tested in `test/calculator-csv.test.js`) and `calculator-link.js` (the weights, cap and poverty count in the page's query string, for a shared link, tested in `test/calculator-link.test.js`). `jsconfig.json` type-checks the calculator's cores from their JSDoc types
  (`npx tsc -p jsconfig.json`, run in CI). `swarm.js` packs dots along one scale for the calculator's chart and the strip visual, and finds the dot nearest a pointer (tested in `test/swarm.test.js`); `dot-notes.js` is the shell that shows that dot's note on hover or tap, used by `calculator.js` and by `strip-notes.js`, which each strip visual loads. `src/_includes/site.js` holds the site's addresses and tagline. They are a tested functional core behind
  `load.js` (`test/archive-*.test.js`, `adr/20261212-2130-site-build-functional-core.md`).
- `test/build-smoke.test.js` builds the real archive and names every page builder or visual that throws and every
  page without a description; `make test` runs it (after `npm ci`).
- `src/_includes/menu.js` builds the header menu from the guides (their `menu` front matter), the tools (its `TOOLS` list: `/tools/` shows the same list) and the home page's "Go deeper" cards (`analysis/START.md`), so changing a card changes the menu
- `src/_includes/layout.js` is the frame of every page: masthead, search panel, footer, preview card, page metadata (title and description from a file's front matter, or set or built in `src/_includes/archive/`)
  and Umami analytics. `src/*.11ty.js` are the templates; `src/assets/` the CSS and scripts. `heading-links.js`, on every page, copies a section's link when its heading's button is clicked; `layout.js` writes the button and links the heading to itself.
  It also points the section's `aria-labelledby` at `<id>-text`, so a script finds a section by its heading's id, not by that attribute.
- `src/_includes/asset-versions.js` puts a version, made from the file's contents, on every link to `/assets/` and on the scripts that scripts load, so a
  new page never runs with a saved copy of an old stylesheet or script. Write the plain address (`/assets/site.css`, `./list-core.js`); the build adds the rest, but not `--serve`
  (`adr/20261230-2030-version-on-asset-addresses.md`).
- The build fails on a broken internal link, a link or import of a file that isn't in `src/assets/`, a link to a `#section` its page doesn't have (`findBrokenAnchors`), an unknown `[[id]]` or an indexable page with no meta description or with a title or description another page uses (`eleventy.config.js` reads the built pages and runs the checks in `src/_includes/site-checks.js`), then Pagefind indexes
  guide, topic, person, glossary and bill pages for search.
- The bills tracker is at `/bills/` (`adr/20261226-1256-bills-tracker-pages.md`): `src/_includes/archive/bills.js` works out
  each bill's step, its progress marks and "what's next" from `analysis/data/bills/<session>.json`, and
  `src/_includes/archive/pages/bills.js` builds the pages, with the vote explanations in `analysis/data/vote_explanations.json`
  (`renderExplanations`, which matches who filed one to a person by full name). The sessions are at `/bills/`, a session's list at
  `/bills/<year>/` (until its file exists, a page with its dates from `budget_calendar.csv` and any drafts from `bill_drafts.csv`), and a bill at `/bills/<year>/hb-2953/`. Our own text on a funding bill is
  `analysis/bills/<session>-<bill>.md` (RUNBOOK, "Bill status"). `src/_includes/archive/bill-mentions.js` finds bill names in any page's text and
  `Page.linkBills` links them by year (`adr/20261227-1250-bill-names-link-by-year.md`); topic and people pages list their bills with `renderBillRows`. To see a session under way, copy the 2025 file to a
  2027 one, cut its histories at a date and build; don't commit it.
- People are at `/people/` and committees at `/committees/` (`adr/20261229-1910-one-people-list-and-committee-pages.md`):
  `pages/people.js` and `pages/committees.js`. A sponsor or voter's name is matched to a person by session and label
  (`findMember` in `bills.js`), which also gives the party they had in that session (`findParty`), `findSponsors` there names the legislators in the bills list's menu (`?sponsor=<person id>` or `?committee=<its page's slug>` in the address makes the choice), `filterVotes` there picks the votes a legislator's page shows for each bill and marks the ones they carried, and `isSentTo` there reads which bills went to a committee from their history.
- The timeline is listed on `/tools/` but stays at `/timeline/` (`adr/20261227-1030-timeline-listed-under-tools.md`).
- Calculators are at `/tools/<slug>/` (`adr/20261209-1246-tools-pages-for-calculators.md`): the formula calculator's
  math is `src/assets/ssf-formula.js`, which its page script `calculator.js` and the build check
  `src/_includes/formula-check.js` both import, so the build fails if it stops giving back ODE's printed grants, General Purpose Grants, ADMw and transportation
  total, or a model number is missing (`test/formula-check.test.js`; golden cases in `test/golden-cases.test.js`).
  What the page shows comes from `src/assets/calculator-results.js` (input checks, and totals, groups and the chart's
  layout from `computeResults()`'s results, `buildStudentRows()`, the table by kind of student, and `computeWeightEffects()`, each weight raised by 0.1 for the "which weight moves the most money" table on the calculator and the method page: data in, data out) and `src/assets/calculator-view.js` (text and HTML from
  those, and the table's filter, sort and columns); `calculator.js`
  only reads and writes the page. Both modules have `node:test` cases in `test/` (`make test`,
  `adr/20261210-0004-node-tests-for-site-functional-cores.md`). The method page
  (`/tools/formula-calculator/method/`) is built in `src/_includes/archive/pages/calculator-method.js` (its text, the
  Changes list from `analysis/updates.csv` and the check that every column of the data files and the CSV has a
  description) from the descriptions in `calculator-columns.js`
  (`adr/20261218-0650-calculator-column-descriptions-in-the-build.md`).

- Topic pages are at `/topics/<slug>/`. The old root URLs (`/<slug>/`) aren't redirected; they get the 404 page, which links to the topic list.
- `.github/workflows/pages.yml` runs the build on every PR and deploys `_site/` to GitHub Pages from `main`.
- The design spec is `design/README.md` (direction C, #155); it links to the commit that holds the mockups.
- CI also runs Biome on the JS and CSS (`npx biome check --write` fixes most of it locally), html-validate on `_site/`
  (`npx html-validate _site` after a build) and `node unused-css.js` after a build, which fails on a selector in
  `site.css` that no page or script uses. Why: `adr/20261124-2226-linters-in-ci.md`,
  `adr/20261217-1419-css-lint-and-unused-css-check.md`.
- `node a11y.js` (`make a11y`) after a build runs axe-core in Chromium on every page and on the states in its
  `STATES` list (calculator, cards, filters, search, bills, phone menu), four at a time, and fails on a WCAG 2.2 A or AA violation; CI runs
  it in `pages.yml`. Why: `adr/20261220-1503-axe-in-a-browser-in-ci.md`.
- Pinned: `@11ty/eleventy`, `@11ty/gray-matter`, `@biomejs/biome`, `axe-core`, `csv-parse`, `html-validate`,
  `markdown-it`, `pagefind`, `playwright` (the version cloud sessions have installed) and `purgecss` (`package.json`).

## Changing the formula calculator

Run `node --test test/calculator-keys.test.js` first; it names every place a weight (a key of `KEYS`) hasn't reached yet.
There are two kinds of new weight:

1. **One the law already has and the department's ADMw breakout prints, but the page doesn't edit**: post-graduate
   scholars at −0.25, or poverty split from foster care and neglected and delinquent. The data exists; the work is plumbing.
   Post-graduate scholars are a fixed term today (`POSTGRAD` in `ssf-formula.js`, added outside `KEYS` in
   `formula-check.js` and `computeAdmwFromCounts`): making them editable means moving them into `KEYS` and removing that term,
   or they are counted twice.
2. **A new category a bill proposes**, such as a count the department doesn't print. Open a research issue for the
   data first (sources, maybe a records request: `RESEARCH.md`, `RUNBOOK.md`), and do the plumbing last.

Where a key `k` must reach, in order:

1. `tools/parse_ssf_districts.py`: the data columns (`CATEGORIES`), then rerun it to rewrite the data file; a weight's own value goes in `ssf_statewide_2026-27.csv`.
2. `src/_includes/archive/pages/tools.js`: `buildFormulaModel` (`counts()` and `weights`), and `FIELDS` for the page's weight box.
3. `src/assets/ssf-formula.js`: `KEYS` (everything else in the math reads it).
4. `src/assets/calculator-view.js`: `LABELS` (the name in chips, the students table and the box).
5. `src/_includes/archive/pages/calculator-columns.js`: `BY`, `GROUP` and `COUNTED`, the CSV's column descriptions.
6. `src/assets/calculator-csv.js`: `SHORT` if the file name needs a short form; the columns come from `KEYS`.
7. `src/assets/calculator-results.js`: `getWeightBounds` if the weight's range isn't 0 to 3 (a negative weight needs a
   negative lower bound); the page's boxes and `readWeights` take their range from it.

The bullet summary at the end of "Who gains and loses" (`getComparisons()` in `calculator-results.js`, `renderComparisons()` in `calculator-view.js`) names kinds of student by their `buildStudentRows()` rows (each with the shares in districts that get more and less, and the median and average change per student: the average alone can be pulled by a few large changes) and groups of districts by their `buildGroups()` rows. A new kind of student needs its key in `STUDENT_KEYS`, its count in `getStudentCount()` and its names in `STUDENT_NAMES`; a new grouping of districts needs its rows in `getComparisons()`'s `groupings` and its label in `renderGroupLabel()`. A new weight with neither gets no bullet. After changing the selection, the thresholds or the wording, run `node test/calc-compare-review.mjs` to rewrite `test/fixtures/calc-compare-review.txt`, read it, and commit it; `test/calculator-compare-sweep.test.js` fails while it is stale.

The poverty count switch (Census or SEP, #642) isn't a weight: `buildPovertyModel()` in `ssf-formula.js` returns the model with
each district's poverty count replaced and the department's kept in `povertyDept`, so everything downstream follows the model it's
given. Its data comes from `tools/parse_sep_counts.py`; the choices behind it are in
`adr/20261230-2310-sep-poverty-count-in-the-calculator.md`.

The test can't check these: the method page's step text (`calculator-method.js`), the worked example's and students
table's wording, the golden fixtures in `test/fixtures/golden/` (a frozen copy of the data; re-freeze it and its
cases together), a changed-weight case for it in `formula-check.js`'s invariant checks, a row in `analysis/updates.csv` and an ADR if the change rests on a reading of the law. Why the
calculator is built this way, and the checks it runs: `adr/20261209-1246-tools-pages-for-calculators.md`,
`adr/20261218-0435-type-check-calculator-with-checkjs.md`, `adr/20261218-0636-build-written-files.md`,
`adr/20261218-0650-calculator-column-descriptions-in-the-build.md` and the method page.
