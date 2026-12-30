# House style

How the site's reader-facing text sounds and looks: `analysis/START.md`,
`analysis/guides/`, `analysis/topics/`, `analysis/people/` pages and `analysis/timeline.md`. It applies to our own sentences; quotes stay
verbatim. The rules on citations, sections and quotes are in `.claude/rules/analysis.md`; this file covers wording. Where AP style
covers something this file doesn't, follow AP. Why these choices: `adr/20261122-1607-house-style.md`.

The mechanical rules are checked by Vale on pull requests (`.github/styles/FOS/`, added lines only, never
blocking); the clarity reviewer checks the rest.

Contents: [Voice](#voice) · [Structure](#structure) · [Weight and certainty](#weight-and-certainty) · [Names](#names) · [Terms for people](#terms-for-people) · [Abbreviations and terms](#abbreviations-and-terms) · [Numbers and dates (AP)](#numbers-and-dates-ap)

## Voice

- **Explainer.** Neutral, and say why a fact matters: what the number is compared with, what it decides, what
  changes if it moves. Not a press release and not a campaign.
  - Yes: "Budget writers start from the current service level: $12.56 billion for 2027-29, last budget's spending
    adjusted for inflation and enrollment. Proposals are measured against it."
- **A general reader.** Write for an intelligent reader who doesn't know the field: a reporter, a legislative
  aide, a school board member, a parent. Don't address any one group ("parents should…").
- **"You"** only in reading guides and how-to text ("If you compare these, compare them with each other"). Facts
  are in the third person.
- **"We" and "our"** are the people who run the site. "Our analysis", "our estimate", "our sum" and "our reading" label our
  own work. Put "our estimate" or "our sum" next to the figure it qualifies, or in the sentence that says why the figure is ours, not trailing at the
  end of a long sentence. Don't use "estimate" for several different things in one paragraph.
  - **"We" for what we did, chose or lack:** "We add a few other bills that matter to schools." "We don't have a
    statewide total." Write "we haven't found" only after a search; otherwise "we don't have".
  - **No "we" for a finding or an opinion** ("we found funding falls short", "we think"): state the fact with its
    citation, or label it "our reading".
  - **No "we" for Oregonians, taxpayers or schools** ("we spend $17,988 per student"): name who.
  - **No "we" in a topic's In short or What the sources say.**
- **"Our sources"** are the documents, recordings and news reports the site has collected, not "the archive". Link the
  first use on a page to the Sources page ([our sources](/sources/)). Next to school revenue, where "sources" also means
  where money comes from, write "the documents we've collected". Often neither is needed.
  - Yes: "We don't have a statement from Kotek on the formula." "None of our sources says when the trigger was last met."
  - No: "The archive has no statement from Kotek on the formula."
  - "Archived copy" is fine for the saved copy of a document.
  - Why: `adr/20261226-1635-we-and-our-sources.md`.
- **The About page and the feedback page** (`website/`, hand-written, outside the files above) speak as the group that
  runs the site, so "we" and "us" are fine throughout. Their other wording follows this file.

## Structure

- **Answer first.** The first sentence of a page or section says where things stand. Background follows. A topic
  page's first sentences follow "A topic page's opening", next.
  - Yes: "Kotek has not said how much her budget will give schools; it's due Dec. 1."
  - No: "In 2024, during her campaign, Kotek said… [three sentences later] She hasn't given a figure."
- **A topic page's opening.** Every topic page has to work for a parent who has never heard of the subject. The
  opening is `## Analysis` up to the end of its first `###` section: a short lead before the first `###`, then that
  section (with no `###`, the first two paragraphs). In plain words, in whatever order reads best, it says:
  - **What the thing is.** A part page also says in a few words what the overview's subject is ("the formula that shares
    state school money among districts").
  - **Where the money goes:** who pays, who gets it and what decides how much. A page that isn't about a payment (test
    results, accountability) says what the thing measures or decides, and for whom.
  - **The takeaway:** the one finding a reader should be able to repeat to another parent. It says what happens or
    what's known, never what to think or ask for. It makes a good first sentence.
  - **What waits until after the opening:** technical detail (which base a rate uses, statute mechanics, how an estimate
    was made; "Length", below, says what leaves the analysis altogether) and news about the subject (a proposal, a
    release, a statement), unless the page is about that proposal. A rounded figure or two for size is fine.
  - **Sections after it** go by default in the order a newcomer would ask: how it works and what the rules allow, how big
    it is and who else it affects, then the debate and the bills that would change it ("Bills and proposals", below),
    then the closing list of what isn't known. History goes where it explains one of these. A status section ("Status
    sections", below) goes earlier when the page turns on it, as on Reserves. A page about a proposal or a law (the
    Governor's budget, SB 141) is ordered around it instead. Both the Online charters and special education cap pages
    close this way.
  - The opening says these things itself, cited, even where In short already does. It counts toward the page's 1,300
    words.
  - Yes, a lead: "When a student moves to an online charter school, most of the formula money for that student moves from
    their home district to the district that sponsors the school. The sponsor must pass on most of it to the school and
    can keep the rest." Its first section then says what an online charter and a sponsor are.
  - No: an Online charters analysis whose first two sections compare minimum payment rates and explain the "Charter
    Schools Rate", and that never says what an online charter is.
  - Why: `adr/20261224-1921-topic-pages-open-for-a-newcomer.md`.
- **One idea per sentence** where you can. Active voice: say who did it. No colon set-ups.
  - Yes: "The Legislature will consider the proposal in the 2027 session."
  - No: "It is a proposal: the Legislature will consider it in the 2027 session."
- **Proposals.** A section on a proposal leads with what it would do, says who decides and when, and gives a per-unit
  figure from a `[DER:…]` row where it helps a reader picture the size (per added school day, per student).
  - Yes: "The budget aims for districts to add four instructional days in the 2028-29 school year … $68.8 million for
    each added day statewide, by our estimate, if all of it pays for the days."
- **Bills and proposals.** A topic page's section on them explains; it isn't a tracker or a list of every bill. It opens
  with what they would change, or whether any has passed, then says what happened to earlier ones and why the subject is
  debated ("Positions", below, still applies). "Proposals", above, covers how to write about each one; for a bill, "when"
  is the session. Leave the section out when the archive has no bills or debate on the subject.
  - **Don't state where a live bill is** in Our analysis: that it was filed, and for which session, is fine, but no
    committee, hearing or vote. A House or Senate bill's stage is in `analysis/data/bills/<session>.json`, refreshed daily from the Legislature's API
    for the bill tracker (#356), and a hearing goes in `analysis/timeline.md`. A final outcome (became law, vetoed, died) belongs in the text.
  - **Live** means until it becomes law, is vetoed, or dies (voted down for good, or not passed when its session ends). A
    passed bill waiting for the governor is still live. So is a draft bill, which has no number yet: it's a row in
    `proposals.csv` until it's filed.
  - **When to edit it:** a bill that matters to the page is filed, is amended to do something different, becomes law, is
    vetoed or dies. A committee move needs no edit: the daily refresh records it. Until the weekly triage opens issues
    for these (#601), whoever works on the page or the bill makes the edit. The refresh records the outcome. A bill
    with its own text (`analysis/bills/`) gets that put in the past tense if it dies or is vetoed (RUNBOOK, "Bill status").
  - The section isn't a status section, even with a vote coming. A status section elsewhere on the page can name a
    session deadline as its next dated event, not a bill's hearing or vote.
  - Yes: "Senate Bill 1555 (2026) would have moved the cost estimate to the Legislature's research office. It didn't
    pass."
  - No: "Senate Bill 1555 is in the Senate Education Committee, with a hearing set for Feb. 10."
  - Why: `adr/20261224-2023-bill-status-lives-in-data-not-text.md`.
- **Status sections.** A status section ("Length" defines it) gives, in order: the answer in plain words, including
  what isn't known and why; one clause on what the answer decides, unless the section before it says so, or a link to
  the section that does; what would count (the tests or steps, as a list when there are several); the next dated
  event, what it settles and its source; and who makes the call. A new forecast or report changes the answer and the
  date; its figures go to "What the sources say", so the section doesn't grow with each one.
  - Yes: Reserves' "Whether an economic trigger is met", after "What a draw needs": "No forecast has met either
    revenue trigger, and our sources don't show whether the jobs trigger is met." Then the three tests as bullets,
    the figures, the next forecasts' dates and which test each can settle, and "The Legislature decides whether a
    trigger is met."
  - No: a section that lists the three trigger tests and each forecast's figures but never says where things stand
    or when that could change.
- **Analysis sections a reader can scan.** Readers scan a page before they read it. A topic's `## Analysis` longer
  than about 250 words gets `###` subheadings, one per question it answers ("Subheadings", below). Use `###`
  only: never add a `##` (`.claude/rules/analysis.md` rule 4), and if two levels aren't enough, simplify the text.
  Each subsection opens with its answer, as above.
  - **Paragraphs** have no more than 5 sentences, one idea each (GOV.UK; Vale `FOS.ParagraphLength`).
  - **Subheadings** are at most 70 characters; aim for under 60 (Vale `FOS.HeadingLength`). That limit covers every
    heading in reader-facing files: page titles (`#`), guide steps (`##`) and every `###`, What the sources say
    included. The points below are for `###` only; a page title names its subject and needs no finding.
    Chart titles have their own limit, 120 (`.claude/rules/analysis.md` rule 4): each states a takeaway and stands
    alone on its chart's page.
    - State the finding in a few words, key words first. Use a "What…", "How…" or "Whether…" phrase when the answer
      will change (a status section) or doesn't fit. Never a label ("Background", "Other issues"); the closing list of
      what isn't known ("Still to find") is the exception.
    - Leave figures, estimates and caveats to the section's first sentences, which give the full answer. A legal limit
      that names the subject ("the 11% cap") can stay.
    - Yes: "Most districts are over the 11% cap"; "What a draw needs"; "Whether an economic trigger is met".
    - No: "In 2026-27, 161 of 197 districts count more than 11%, and about 17,500 counted students carry no special
      education weight".
    - Place one about every 3 to 5 paragraphs (GOV.UK); no tool checks this, so whoever writes the section places
      them. Rewording one changes its link address, so update links to it.
    - Why: `adr/20261226-1842-short-subheadings.md`.
  - **Bullets** only for parallel items (conditions, options, open questions): at least two, after a lead-in
    sentence, and each bullet keeps its own citations. An argument or an if/then chain stays in prose. Don't put
    several lists close together.
  - **Tables** for three or more pairs of numbers the reader compares side by side (a share and two estimates of its
    cost): put a sentence before it with the finding, and keep it to three columns so it fits a phone. One or two pairs stay in the sentence.
  - Yes: "### What a draw needs", a lead-in that says what it takes ("Lawmakers can spend the fund's balance only
    with a three-fifths vote and one of three conditions"), then one cited bullet per condition.
  - No: one 250-word paragraph that runs from the vote rule through a proposal to officials' objections.
  - **Positions** get no section or list of their own anywhere on a topic page, What the sources say included. Our
    analysis gives at most one sentence on where officials' stances stand, plus our own inference; each stance is a
    row in `analysis/positions.csv` or `proposals.csv`, which the people pages and the topic pages list. `make check`
    warns on a heading that names positions or stances.
  - Why: `adr/20261127-0051-analysis-subheadings-and-lists.md`.
  - **What stays in "Our analysis":** what a general reader needs to follow the decision. Side details go to "What
    the sources say": how an amount splits between the General Fund and Lottery Funds, two documents giving a share
    against different bases, an item outside the page's subject (child care buildings on a K-12 page). A document
    not archived yet goes in the page's closing list of what's still to research. "Length", below, says how to
    tell what stays.
  - **Charts:** don't repeat in text what a chart on the page shows. Keep the sentence that answers the
    subsection's question, and say what the chart can't (an assumption, a gap).
  - **Citations in the analysis:** cite each source fact inline, with the tag its line under "What the sources say"
    uses, right after the fact and before the comma or period. Tags back to back show as one chip. Put no source
    chip on our own reading ("by our count", "most likely"), and no "Sources:" lines or "(see … below)" pointers.
    Rule 4 in `.claude/rules/analysis.md` covers the citations; why:
    `adr/20261205-2215-analysis-cites-sources-inline.md`.
- **Length.** A topic's Our analysis is read by a parent or a legislative staffer who wants
  to know how the thing works and how sure we are, not how we checked. It should take about 5 minutes: at most
  1,300 words (about 238 words a minute; Brysbaert 2019). On an overview page, a section past about 600 words
  is trimmed first. It becomes a part page (`adr/20261213-2348-overview-and-part-topic-pages.md`) only if it is
  still past 600 words and is a lasting section; a status section stays on its overview page ("Status sections").
  A part page past 1,300 words is trimmed. `tools/check_citations.py` counts prose words (citation tags, comments
  and link targets left out), warns on both, and `--lengths` lists every page. Why:
  `adr/20261219-1527-topic-page-length.md`, `adr/20261220-1403-split-lasting-sections-and-status-sections.md`.
  - **Lasting or status:** a status section is one whose answer a known coming event (a forecast, a report, a vote)
    will replace. A lasting section stays true after that event: how a mechanism works, how a decision gets made,
    history. A section on what the archive doesn't have yet is neither: it goes to the page's closing list (below).
  - **The test:** a sentence stays only if removing it would change the answer to its section's question. The
    section's first sentences state that answer, so the test has something to judge against.
  - **Always keep:** the opening's three parts ("A topic page's opening"); what the thing is and how it works, including where its money comes from; the baseline a figure
    is compared with; one assumption sentence for each estimate; who said something and when, where the statement is
    the point; the steps of a mechanism (SB 141's ladder of consequences); a gap sentence that stops a comparison
    the reader would otherwise make.
  - **History** stays when it explains how today's mechanism came to be, sizes today's number, or is precedent for
    a decision still to be made: at most one history section a page, answer first. A trend over years is a line
    chart, and the text doesn't repeat it. Longer history is a part page or a guide step. The history of a source's
    own figure (its revisions and release dates) goes to "What the sources say".
  - **Move or delete:**

    | Kind of text | Where it goes |
    |---|---|
    | Statute subsections, formula mechanics, a bill's procedural steps | "What the sources say", as cited and dated lines; a live bill's current stage is in `analysis/data/bills/<session>.json`, not on the page |
    | A source's revisions, release dates and own caveats | "What the sources say" |
    | Our reconciliation of two sources or two figures | Deleted, unless it changes the answer (then one clause) |
    | Method checks, cross-checks, exact values | "Derived figures" (usually there already); the text keeps the rounded figure |
    | Our own remarks on a source ("the deck doesn't say which index") | Deleted: they're inference, so rule 4 keeps them out of "What the sources say" |
    | What the archive doesn't have yet | One closing list, a line each, or the research issue |
    | How we searched | The issue or the PR |
    | A side topic | The page that covers it, with a link |
    | Officials' positions, listed or summarized | `analysis/positions.csv` and `proposals.csv`; one sentence on where they stand stays (see "Positions") |
    | One district on a statewide page | A short example at most |
    | "(below)" and "(see … below)" pointers | Deleted |

  - **A trim** deletes or moves text word for word, adding at most a joining word. It keeps exact figures (rounding
    is for new text) and every citation: a fact moved to "What the sources say" takes its tag along
    (CI runs `check_citations.py --kept`, which fails a citation that leaves every topic page). After a cut, check for a reference
    left stranded: a pointer word, a figure used again later, a `[DER:…]` tag whose only sentence went. One exception: a
    trim may reorder sections, and write the sentences a page's opening lacks ("A topic page's opening"), from facts
    in documents already archived, each with its cited line under "What the sources say". The PR lists those sentences
    apart from the cuts.
- **In short.** Each topic file has a `summary` in its front matter, shown as "In short" at the top of the page and
  on the topic's card wherever the topic is linked. Write it for a parent with no budget background: two or three
  sentences of prose, about 35 words in all and no more than 25 words a sentence (`tools/check_citations.py`
  fails a summary that runs past 40 words, has a sentence over 25 words, or isn't two or three sentences). Why: `adr/20261205-2225-short-durable-topic-summaries.md`.
  - **One main question.** The first sentence says what the thing is; the rest says how it works or what the main
    finding is. Everything else stays in "Our analysis".
  - **At most one figure**, rounded ("about $1.3 billion"), matching the cited figures below.
  - **Nothing that dates.** No recent events, release dates or "so far": the summary stays true until the law or
    the facts change.
  - **No positions.** No statement or stance of an official or group, attributed or not.
  - **A gap only when it's the page's main point**, worded "No document yet shows whether …".
  - **Terms:** the official term with a short plain definition beside it ("an economic trigger, one of three
    conditions in the constitution"). No abbreviations.
  - **No new claims:** every sentence restates something cited further down the page.
  - Yes: "The Education Stability Fund is one of Oregon's two savings accounts, with about $1.3 billion. Lawmakers
    can spend its balance only with a three-fifths vote plus an economic trigger, a downturn condition in the
    constitution, or a governor's emergency."
  - No: a 220-word summary with forecast dates, a 2021 veto and three officials' positions.
  - A guide's `summary` follows the same rules; each sentence restates a cited sentence in the guide.
- **Search titles and descriptions.** Topic files and person profiles have a `description` in front matter, shown
  under the page's link in search results and link previews; a topic with a long H1 also has a
  shorter `title` (the lengths: `.claude/rules/analysis.md` rule 4, enforced by `tools/check_citations.py`). The
  description is one sentence that says what the page covers and
  its main finding, with the words a reader would search for (State School Fund, not "the fund"). Same rules as
  In short: plain words, no abbreviations, no new claims. The title names the subject first; the site adds
  "· Oregon Ed Trail".
  - Yes: "Oregon shares its State School Fund among school districts by a formula in state law that counts enrollment
    and gives extra weight to some students."
  - No: "This page looks at the formula." (says nothing a search result can use)
  - Glossary pages are built, not written: the description is the term's name and a colon ("Full name (ACRONYM)" for
    an acronym, since people search the acronym), then its `tooltip` (the build falls back to the definition's first sentences, but every row has one), and the
    whole must fit in 160 characters. So a tooltip says what the term is, briefly, without repeating its name (rule 11
    in `.claude/rules/analysis.md`; `check_citations.py` checks both).
- **No issue numbers in reader-facing text.** Say what's still to research in plain words, without "(#57)". The
  work is tracked in a research issue, which the footer's "Research in progress on GitHub" link lists on GitHub (open issues with the
  `research` label). A topic's maintainer note (the paragraph before `## Analysis`, shown at the page foot) may keep issue
  numbers.
  - Yes: "Still to research: outcomes over time set against funding, and unfunded mandates."
  - No: "Still to research: outcomes over time (#58) and unfunded mandates (#72)."

## Weight and certainty

- **No more and no less weight than the evidence supports.** Tense and mood match the record: a bill that died
  "would have" done something; a proposal "would" do it; a law "does" it.
- **Note an absence only where its presence would be expected.** A budget that draws on no reserve in a year with no
  downturn is normal; say what it does instead.
  - Yes: "The budget expects $347.3 million of lottery money, the Education Stability Fund's 18% share of lottery
    transfers, to go into the fund in 2027-29."
  - No: "The budget names no withdrawal from the Education Stability Fund's principal."
- **Say plainly what's known and what isn't.** No hedge words ("appears to", "seems", "may possibly").
  - Yes: "The Oregon Department of Education has not published 2027-29 estimates. The latest, from March 2026, …"
  - No: "It appears estimates may not yet be available."
  - Our own inference may say how sure it is, if it's marked as ours: "most likely her April 2026 Executive Order
    26-06, by our reading".
- **Comparison words, not verdict words.** Our own sentences use neutral comparisons: "less than", "more than",
  "the largest in dollars, not adjusted for inflation". Verdict words ("cut", "shortfall", "record", "historic",
  "underfunded", "windfall") appear only when attributed to whoever used them, with a citation.
  - Yes: "$400 million less than the current service level. The Oregon School Boards Association calls this a cut
    [SRC:…]."
  - No: "a $400 million cut"
- **Name the source in the sentence only when it changes what the sentence means.** The citation chip already names
  the document. Write "according to …" or "… estimates" for an estimate, a position, a contested claim, an advocacy
  group's claim, or a secondary or news source; an estimate or projection gets it even when an agency publishes it. A
  fact an official document states about its own subject (a statute, a budget, an agency report giving its own actual
  figures) carries no attribution beyond its citation.
  - Yes: "State money is about two-thirds of the formula's money [SRC:…]." / "The commission estimates $16.2 billion
    [SRC:…]." / "…, according to the Oregon Encyclopedia [SRC:…]."
  - No: "State money is about two-thirds of the formula's money, according to the Legislative Fiscal Office's 2025-27
    budget review [SRC:…]." (repeats the chip)
- **Write both sides of a comparison in full**, with the same measure on each side, and describe a group instead of
  using its statistical name.
  - Yes: "a district with 30% Census poverty gets 5% less per student than a district with 5% Census poverty"; "AIR
    sorted districts into five groups by economic need. The group with the most need …"
  - No: "… than one with 5%"; "districts in the highest fifth"
- **Every number has its scale and baseline.** Compared with what, for what period, from when. A percentage change
  gives the starting value. A big number gets a sense of scale (a share or per-student figure from a `[DER:…]` row,
  not arithmetic in the text).
- **An estimate carries its main assumption** in the same sentence or the next, or says that it rests on
  assumptions and links to where they're listed (a topic's "What the … don't say yet" list).

## Names

- **First mention in running text:** AP title and full name. For legislators, add party and district, and say
  where the district is at least once per page (most readers don't know district numbers): "Sen. Jane Doe,
  D-District 14 (Beaverton & Southwest Portland)" (or "and"). After that, "Doe" or "Sen. Doe, D-District 14" is
  enough. Add the role when it helps a reader place them: "…, who chairs the Senate Education Committee". Governors and other
  statewide officials need no district: "Gov. Tina Kotek".
- **Later mentions:** use the last name ("Kotek"). Name the person at the first mention in each paragraph or bullet,
  and again after another person, group or "we" has been the subject. A pronoun is fine while the sentences
  stay on that one person. Why: `adr/20261222-1600-names-before-pronouns.md`.
  - **Quotes and positions:** the sentence that introduces one names the speaker, unless the sentence before it
    already quotes the same person.
  - **No stand-ins:** don't write "the governor" or "the senator" to avoid repeating a name. "The governor" is for
    the office: "appointed by the governor".
  - Yes: "On Dec. 1 Kotek said she is 'supportive of revisiting the formula'."
  - No: "We don't have a bill from her. On Dec. 1 she said …"
- **A legislator's own page** shows party, chamber, district number and the district's area in its card, so the
  profile in `analysis/people/` doesn't repeat them.
- **Where these come from:** party and district from `analysis/data/legislature/legislative_memberships.json` (the
  person's last row) and `area` from `analysis/people/people_notes.csv`, cited to the member's official page on the
  Legislature's site. `area` is the place label on that page's district line, copied
  exactly, so it stays in sync with the Legislature: "Democrat - District 22 - N/NE Portland" gives `N/NE Portland`
  (a role after the places, like "- Whip", isn't part of it). `tools/check_citations.py` errors if the archived page
  no longer contains it, and if a full label in the text ("D-District 14 (Beaverton & Southwest
  Portland)") matches neither some row's `party`, `district` and `area` nor the district line of a member page cited
  in the same paragraph (it doesn't check that the row is the person named, or the chamber). In running text, write
  the label as it reads: compass abbreviations (N, NE, SW, N/NE) are
  fine in a district label, and "&" may be written "and"; add nothing else. The label names the places the
  Legislature lists, not the district's full extent, so write "(Beaverton & Southwest Portland)" or "(Beaverton and
  Southwest Portland)", not "which covers …". We don't use hometowns: most member pages don't state where the
  legislator lives. If a person's columns are empty, use the title and full name, and don't guess.
- **Title at the time:** name someone by the office they held when they did what the sentence says, then say what
  changed: "sponsored by Sen. Daniel Bonham, R-District 26, who resigned from the Senate in 2025", not "former Sen.
  Bonham". Use "former" only for someone already out of office at the time ("at the request of former Sen. …").
- **Elected, not yet seated:** no title. "Tammy Carpenter, D-District 27 (Beaverton and Cedar Hills), who won the
  seat in the Nov. 3, 2026, election (unofficial results)", until the results are certified; then "Rep.-elect".
  "Won" needs a source that calls the race (an outlet or the certified results), not only an unofficial count.
  Until they have a member page, the area comes from the current seat holder's member page.
- **Old rosters:** when a district number comes only from an older roster (a departed member's page is gone), say
  which years it covers: "R-District 28 in 2021-22".
- **Agencies and groups:** full name, then a plain short form: "the Department of Administrative Services … the
  department", "the Quality Education Commission … the commission".

## Terms for people

These rules also cover text written into the site's own pages, such as the calculator and the bills tracker.

- **People first.** Name the person, then the circumstance or the program: "students with disabilities", "families in
  poverty", "students in foster care". Don't use a condition as a label for someone ("poverty families", "disabled
  students", "the homeless"). This applies to any group, whether or not it's in the table below.
  - **Exceptions:** "English learners", the usual term in federal law and education data, and the wording a person or
    group asks for.
  - Mention a circumstance only when it matters to the sentence.
- **A law's or agency's wording for a group stays in quotes.** Summaries of a law use our own words.
  - Yes: "State law adds 0.25 for each student from a family in poverty."
  - No: "State law adds 0.25 for each student in a poverty family." (ORS 327.013's phrase is "in poverty families".)
  - When the law's label would puzzle a general reader, say in plain words who it covers first, then give the label in
    quotes: "each child in a state-recognized facility because of neglect or a juvenile court case ("neglected and
    delinquent children" in the law)". After that, use the plain words.
- **Name the measure.** Two sources can count the same group differently, so say whose count a figure is, on first
  use in each section.
- **One term per group.** Use the term in this table. A document's exact name for a measure or program stays as printed.

  | Write | Not | When |
  |---|---|---|
  | students from families in poverty | poverty families, poor students | in general |
  | students counted in poverty | students in poverty | the State School Fund formula's count, based on Census data |
  | Students Experiencing Poverty | | only the Oregon Department of Education's measure of that name, explained on first use |
  | English learners | ELLs, limited English proficient students | |
  | students with disabilities | disabled students, special needs students | the group as a whole |
  | students in special education | special education students, SPED students | students counted for special education services |
  | students in foster care | foster children | |

- **Not "by hand".** Say who did it or what was done: "we add a few others", "the list
  leaves out bills about colleges". Notes for maintainers and code comments may use it.
- Why: `adr/20261226-1559-terms-for-people.md`.

## Abbreviations and terms

- **Spell out; rarely abbreviate.** Use an abbreviation in text only if a general reader knows it without help
  (K-12). "The State School Fund … the fund", not "SSF". Spell out the rest on first mention per page, even
  familiar ones: "the Public Employees Retirement System (PERS)", then "PERS".
- **Technical terms** (ADMw, CSL, extended ADM) belong in tables, methods and glossary rows. In text, describe
  them: "weighted enrollment", "the current service level".
- **Define a term in the text** the first time it appears on a page, in a few plain words: "the fund's current
  service level, the cost of keeping existing programs going". The glossary card opens on hover or tap, but a reader
  shouldn't need it to follow the sentence. Dates, rules and caveats go in the term's glossary row, not the text.
- **One explanation, one place.** How a mechanism works, and each of our estimates, is explained on one topic page;
  other pages give one sentence and link to its heading. A part page gives one sentence of context and links to its
  overview page rather than explaining it again. A figure a source prints may repeat, with the same citation as on its
  home page. An explanation that repeats across pages (the 2027 session's dates and extension
  rule) goes in a glossary row, and the text uses the row's term or full name exactly ("the 2027 session"), so the
  site links it on first use. Variants ("the 2027 legislative session") get no card. "The 2027 Legislature" is the
  body that sits in it, not the session, and stays as is.

## Numbers and dates (AP)

- **Money:** $12.56 billion, $256.6 million, $36 million, $4,500. In prose, give amounts of $1 billion or more in
  billions to two decimals ($12.61 billion); where a figure leads a page, add the source's exact figure once in
  brackets ($12.61 billion ($12,606.0 million)). "What the sources say", tables and derived rows keep the source's
  precision, and a derived figure shown in billions gets its own row in billions. A chart label uses the same unit as
  the text beside it. A table may put the unit in its column header ("$ billion"). A negative amount takes a minus
  sign (−, U+2212, not a hyphen) before the dollar sign: −$2.5 million, as the site's build prints it.
- **Numbers:** one through nine in words, 10 and up in figures; figures for ages, percentages and money.
- **Percent:** 4.2%. Percentage points: "3 percentage points", not "3%".
- **Dates:** Dec. 1, 2026; March 2026 (months with a day are abbreviated: Jan., Feb., Aug., Sept., Oct., Nov.,
  Dec.; March through July are never abbreviated). Days of the week aren't abbreviated.
- **Reports and forecasts:** one name per document, the one it uses for itself (its headings and table titles), and
  the release date once per page, on first mention: "the December 2026 revenue forecast, released Nov. 18, 2026"
  (its executive summary and most of its tables are headed December 2026; its cover gives the release date, not a
  month name). After that, "the December 2026
  forecast". Never two names for the same document, on one page or across the site.
- **Studies:** say who did it and the year on first mention, in the opening if the takeaway rests on it: "a 2025 study for
  the Legislature by the American Institutes for Research (AIR)". Name it again ("the 2025 AIR study") when the text
  returns to it after another study, and at its first mention in each section. This is an exception to "Name the source
  in the sentence only when it changes what the sentence means".
- **Budget periods:** 2027-29, "the 2027-29 budget" (two years). Avoid "biennium" in text except in quotes.
- **Bills:** "Senate Bill 1555" on first mention, then "SB 1555". Give the year once on each page, right after the number:
  "Senate Bill 1555 (2026)" or "SB 1555 of 2026". Numbers start again each session, so the site links a bill only when the page gives its year
  (`make check` warns; `adr/20261227-1250-bill-names-link-by-year.md`). Never add one inside a quote.
