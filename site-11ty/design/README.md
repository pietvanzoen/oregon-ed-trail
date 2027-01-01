# Site design: direction C, "Kitchen table"

The maintainer picked direction C (Nov 23, 2026) from three drawn options. The mockups (exports from the design canvas; open
them in a browser) and the screenshots are no longer in the tree: they're at [commit 2288eb1](https://github.com/pietvanzoen/oregon-ed-trail/tree/2288eb1/site-11ty/design), the last commit that has them
(`direction-c/`, `chrome/`, `home/`, `search/`, `screenshots/`). This file is the spec; the mockups win where they show
something this file doesn't.

Work happens on `site-11ty/` (#155). Light only, no dark mode for now.

## Tokens

| Token | Value | Use |
|---|---|---|
| Blue | `#005eb8` | masthead, In short header, primary buttons, links |
| Deep blue | `#003087` | link hover, figures in number tiles, kind labels on cards |
| Ink | `#212b32` | body text |
| Muted | `#4c6272` | secondary text ("Our interpretation, not a source", dates) |
| Ground | `#f0f4f5` | page background, number tiles, secondary buttons (a third level: white with a 2px Blue outline and Blue text, `.cta-2`, `.btn-line`) |
| White | `#ffffff` | cards |
| Analysis | `#fff4cc` | "Our analysis" card and inline "Our analysis:" highlight |
| Accent | `#ffb81c` | the logo mark's dot only (decorative; never carries text) |
| Focus | `#ffeb3b` with `#212b32` border | keyboard focus and the pill being previewed |

Pie charts (`.viz-pie-wrap`): the first group's slices in Deep blue, Blue, `#5f93cc`, `#9dc1e8` and `#cfe1f4`, its inner ring `#d3e4f5`;
the second group's in Muted, `#9aabb7`, `#c9d2d8`, `#e1e6e9` and `#eef1f3`, its inner ring `#d5dde2`. Every slice is named in the list
beside the pie, so colour is a second cue.

Line charts (`.viz-line-wrap`): lines in Deep blue (solid), `#5f93cc` (solid), Muted (dashed) and Deep blue (dotted), in
series order. Each line is named at its end, so the dash pattern is the second cue and colour the third. Gridlines in
`--line` (`#d8dde0`), the $0 line in Muted. Hover values (wide plots only) are white on Ink.

Pills by kind (background / border / text). Kinds differ by icon and word first; colour is a second cue:
- Document: `#e8f1fa` / `#b9d3ee` / `#003087`, page icon
- News: `#f3ecfa` / `#d6c3ea` / `#4a2a7a`, newspaper icon
- Our sum or estimate: `#fff4cc` / `#e8d48a` / `#4d3d00`, calculator icon
- Recording: same as document, video icon
- Other archive: same as document, box icon
- Several sources of different kinds: same as document, stacked-pages icon, with the count

Section headings (`h2` and `h3` with an id, in the article; `renderHeadingLinks` in `src/_includes/layout.js`): the heading is a link to itself, in its own
colour, underlined on hover, so a click puts the section in the address bar. A heading that already holds a link or button keeps it and isn't a link to itself, so on touch screens its copy button doesn't show. A copy-link
button (`.h-link`; `src/assets/heading-links.js` does the copying), 20px in the heading's colour, shows right after the last word while the heading is hovered or has keyboard
focus; on touch screens, after a tap on the heading (it is then the `:target`). It copies the section's address, and "Link copied." shows for five
seconds at the foot of the window (`.copy-status`, white on Ink, a live region). The icon doesn't change to a tick. The button is hidden in print and
without JavaScript; the headings are links either way.

Label pills (`.pill`): option kinds (baseline, benchmark, proposal) and status (Open, Answered, Decided, Not planned) are grey
text pills, capitalised, with no icon and no colour: the word is the cue.

Badges (`.badge`): what a person is now, in words and colour: blue "Senator", "Representative" or "Governor", grey "Former
senator", outlined "Representative-elect", and light blue for each leadership role ("Speaker of the House", "Chair, House
Education"). They open the card on a person's page. In every list of people only the grey one shows, after the name; a
preview card has "Former senator" as its kind label. In a legislator's **Votes** table and a bill's **Committee votes** a badge is
the vote: "Yes" blue, "No" outlined, and "Excused" or "Absent" grey. Never red and green, which would read as a judgement.

Type: Lexend (Google Fonts), weights 400/500/600/700. Sizes: title 40 desktop / 30 phone, section heading 25,
body 19 desktop / 17 phone, small 15, pills and labels 14. Line height 1.6 body, 1.15 titles.

Masthead: the mark, the site name and under it the tagline **Following the money behind Oregon's schools** in light
blue `#e8f1fa` on the masthead blue, 15px desktop / 13px phone, on every page.

Shape: cards radius 12, number tiles 10, pills full round, bottom sheet 16 with a drag handle. Card shadow
`0 10px 30px rgba(33,43,50,.2)`. Touch targets at least 44px (48 for sheet buttons).

Icons: inline stroke SVG (24 grid, stroke 2, `currentColor`), never emoji, in `src/_includes/icons.js`. The mark: a
white rounded square with a dotted trail in blue ending in a gold dot (see the mockups' masthead, or
`src/_includes/layout.js`). Why these rules: `adr/20261210-1924-one-icon-per-meaning.md`.
- **One icon per meaning, one meaning per icon**, always beside its word (citation chips name theirs with
  `aria-label`, the card and the footer legend). Decorative, so `aria-hidden`.
- **The set:** doc (a document), news (a news report), video (a recording), archive (another research archive),
  stack (several sources of different kinds), calc (our calculation or estimate), think (our analysis), topic,
  guide, term (glossary), person, chart, diagram (pages without a kind of their own, such as the
  timeline or What's new, keep the topic bookmark); the home page's four entry points decision, dollar,
  share and school; calendar (coming-up date); capitol (an act or vote of the Legislature), signed (an official's signed declaration
  or order) and trigger (an economic trigger), first on the Education Stability Fund diagram; bill (a bill), hearing (a public hearing), committee (a committee's work session and vote) and law (an Oregon Laws chapter), first on the How a bill moves diagram; stop (a solid grey octagon before each flow stop line, where a path stops; one page, and grey so it doesn't read as a warning, both kept at the maintainer's request; also on the bills tracker's steps and group heading, and in a stopped bill's status label, white on grey); conferees (members of both chambers in a conference committee), onward (passed both chambers) and clock (past a deadline), on the bills tracker's steps, its group headings and each bill's status label; conferees is also on the How a bill becomes law diagram; up, down, diff and divide (calculator only, always with a signed
  number and its word); reset, send and download (the calculator's Back to current law, Share and CSV buttons, added at the
  maintainer's request on one page); tool (the Tools group, in the header menu); link (copy a section's address, after its heading); question (send a question or correction about a section, at its card's foot); search, chevron and close (controls).
- **A control that shows more on the same page is a `<details>` with the browser's arrow**, in plain text (`.read-more`), with no outline or box of its own inside a card. It isn't blue or
  underlined: that is how a link to another page looks. The arrow stays when it is open, so the reader can close it.
  The exception is the bill tracker list, whose "Show all" is a grey button because the filters change what it counts.
- **No icon marks a stance, a rating or a judgement**: no ticks, crosses, warning signs, stars, scales or targets,
  and never red and green. Direction arrows are blue (more) and orange (less).
- **Not icons:** navigation (except the top level of the header menu: guide, tool, topic and person), units ($ and % are their own symbols), venues, stances and promise ratings stay text;
  option kinds and status are label pills.
- From here on, a new icon is added only for a meaning that recurs on three or more pages. The current drawings are placeholders
  for a commissioned set; swap the paths in `icons.js` and keep the names.

Conditions (`.cond-*`, `kind: conditions`; `adr/20261212-0739-conditions-visuals.md`): groups with a solid 1px Muted border (radius 12),
headed "All of these" or "At least one of these" and joined by "and"; cards Blue 2px border, `#e8f1fa` fill, Deep blue 14px labels
(500), "or" between the cards of an "any" group, a Ground result box. Dashed borders mean `open` only. No icons: the label carries
the meaning. The seat figure is plain HTML and CSS, not icons: one `<span>` per seat, a 16px circle outlined in Muted, filled for the votes needed,
10 columns with a 2px gap in every chamber so the Senate reads as half the House; the grid is one `role="img"` with a generated
label and the seats are `aria-hidden`. Slate, never Blue or a party colour; the key says "Votes needed (not any party's seats)".

Flow (`.flow-*`, `.fs-*`, `kind: flow`; `adr/20261230-1526-flow-diagrams-keep-the-picture-on-phones.md`): one SVG that scales
with the figure at every width; phone readers zoom. Embedded, its text version sits closed under it.

Calendar (`.cal-*`, `kind: calendar`; `adr/20261215-0649-calendar-visuals.md`): lanes with a 132px name column and 1px Line
borders, months across with Line gridlines. A one-day event is an 11px Deep blue diamond (white fill when tentative) with a
13px label and a 12px Muted date under it; a span is a 26px Blue bar with white text; an expected span is a 12px hatched bar
with a dashed Muted border and its label under it. The `rule` is a 2px dashed Ink line; labels sit on a white ground so
it never runs through text. A lane's rows run top to bottom in date order: an event shares the last row if there's
room, or opens a new one under it. A key under the plot names the shapes. Below 720px of figure width the plot gives way to the
dated list (tentative and expected items get a dashed left edge).

Bills tracker (`.bill-*`, `/bills/`; `adr/20261226-1256-bills-tracker-pages.md`): the sessions page has a card per session, newest
first: its name (link), length, numbers at 28px Deep blue over a Muted label, each beside its step's icon in a 40px Blue ring
(Muted for vetoed and died), and a link to its school funding bills. A session with no bills yet has a card with its start date, and a page of plain cards: what the list will show, key dates and the earlier sessions. A session's list opens with those
same numbers, then the search box (search icon inside, except on the narrowest phones), a menu of the committees bills were sent to and the legislators who sponsored them, one choice at a time, each with how many (beside the search box, or under it when there's no room; legislators are last name first, only here), the filters and a card per step, those furthest along first (law first once the session is over). Bills by step, the side card,
counts the steps of the How a bill becomes law diagram, with Ways and Means apart: a 28px Blue ring with its icon, the name as an underlined link and the number of bills; a step with none
is Muted, not a link, with a 12px ring. In Muted under them: Past the deadline and Died or vetoed, where bills leave the route during a session. Once the Legislature
adjourns, each bill that died counts at the step where it did, or under Died or vetoed while another bill still waits at that step. A filter hides the steps with no match.
When the columns stack, the card is a closed row above the list. A row is the number (link), grey topic tags, the
summary at 17px, a Muted line of sponsors (up to three chief sponsors with party, "and 2 more" with their parties, then the
number of other sponsors; left out on topic, person and committee pages), a Muted line of facts and the four steps (Committee, first chamber, second chamber, Governor). A bill sent to Ways and Means gets a fifth, before the chamber
that sent it votes; on a bill no other committee sent on, such as a budget bill, it takes Committee's place. A step's mark
says its state by shape as well as colour, with the state in words for screen readers: Blue circle with a tick (done), thick
Deep blue ring (now here), Muted square with a bar (died, voted down or vetoed here), white square with an exclamation mark (past the
deadline) and an empty circle (not reached). A bill both chambers passed in versions they never agreed on has three ticks and no stop
mark: it stopped between steps, and the line beside the pill says where. These are progress marks, not icons, so the no-ticks rule above doesn't
apply. A bill page with no name of ours opens with the Legislature's summary. Then comes a status card (pill, the steps at 34px with dates, how it ended or what's next, last action), then In
short when we've written one. In its history, the actions that move a bill carry their step's icon and the rest a grey dot. A group shows six bills until "Show all". On phones the steps go under the text.

Sankey (`.sk-*`, `kind: sankey`; `adr/20261216-2324-sankey-visuals.md`): Deep blue 12px nodes, bands in Deep blue at 28%
opacity, widths to one scale with a 1px minimum; 14px labels (600) with the amount (400) under them, on a Ground halo.
With `streams`, each band takes its source node's stream colour at 38% opacity, in order Deep blue, `#7a3f9d`,
`#8a5a00`, `#c05600` and Muted (no green or red), and a key above the plot names them; the labels and the text version name every
source, so colour is a second cue.

Strip (`.strip-*`, `kind: strip`; `adr/20261226-1117-strip-charts-one-dot-per-district.md`): one Deep blue dot per district at 50% opacity with a
white edge, its area growing with students; a dashed Ink line and a 13px label (600) for the state average; Line gridlines
at each step. Dots past the end of the scale sit on its edge with an Ink outline and are named under the plot. Drawn at
760px and 320px wide; the figure shows the narrow one below 600px. Hovering or tapping turns the nearest dot solid with an Ink outline and shows its note
(`.dot-note`, the calculator chart's white box). The table scrolls inside a 420px box with its header fixed.

## Link-preview cards

Every indexable page names a 1200x630 PNG in `og:image`, laid out in `src/_includes/og-layout.js` and drawn at build time by `src/_includes/og-card.js`
(`adr/20261210-2213-link-preview-cards-at-build-time.md`). Home: the mark, site name, tagline and the home description
on Blue. Other pages: a Blue masthead bar (mark, name, tagline), the page's kind as a pill (Topic, Guide, Chart,
Diagram, Term, Person, Tool), the title in Ink at 64, 54 or 46px by length (three lines at most), and the page's
address in Muted at the foot, on Ground. No figures or stances on cards. The fonts in `src/_includes/fonts/` are Lexend v26 static TTFs from Google Fonts (`fonts.gstatic.com/s/lexend/v26/`, SIL Open Font License in `OFL.txt`). Cards are drawn only in CI; preview them locally with `CI=1 npx eleventy`. Check a change at 400px wide, about the size
Slack and iMessage show them.

## Page structure

Topic page, top to bottom: breadcrumbs; title; **In short** card (blue header bar, white body, 21px text) from the
topic file's front matter `summary`; **Our analysis** card (the `## Analysis` section, yellow, with
"Our interpretation, not a source"); **What the documents say** card; the generated **Positions on record**, **What they've said** (three quotes, newest first, then "Show all N") and **Bills** (ten, the last to move first, then "See N more bills"; all of them print) cards, when the topic's `mechanisms` have rows; **Our calculations** (`## Derived figures`)
as tiles when there are at most 4 rows with short values, otherwise a plain table in the card. Side column: "On this
page", "Related pages" (backlinks, each with its kind's icon, see Icons) and "Terms on this page" (every `glossary.csv` row the page uses, each linking
to its term page with a preview card; past 10, the rest behind "See N more") cards; on phones, "On this page" is a closed row
above the article and the other two go below it. The box is the same on every page that has one: topics, guides, tools and the Sources, Timeline and What's new lists
from two sections, people and committees from three, bills from five. "In short" counts; the Legislature's summary doesn't when it opens a bill's page (`TOC_FROM`, `finish.js`). A topic without a `summary` shows no In short card.

Term page (`/glossary/<slug>/`, often where a search lands): title, the cited definition, then a **Read more** card
(`.readmore`, blue left border): the term's main topic page (the first of its `glossary.csv` `topics`) with that
page's description, the others under "Also explained in", and a line pointing to a guide (the one that walks through
the main topic, else the first). Its "Related pages" card is grouped by kind under small uppercase labels (`.side-k`):
Topics, Guides, Charts and diagrams, People, Terms, Bills (ten, then "See N more"), Other pages. Any page with a bill among its related pages is grouped the same way.

Person page: back link, name, a white summary card built from `people_notes.csv` joined to `analysis/data/legislature/` (office and district, party, area, the
2027 role with a "2027" tag; the badge row first), then the profile, if there is one. People get no prose summary: their card stays factual. Someone who has left has no "Sen." or "Rep." in the heading, and "Held Senate District 26" for their seat. Every section is a white card, and a profile's
Analysis the yellow "Our analysis" card, as on topic pages. Then **In their words**: their quotes (`.quote-list`), newest first, three and the rest behind "Show all N". For a legislator, then **Seat and committees** (the latest session; earlier ones behind an arrow) and
**Bills sponsored**: school funding bills first, the rest behind "Show all N". Past ten bills, the bill tracker's search box ("Find a bill", without its filters) sits above them: it searches the
whole list, hides "Show all" while it holds text, and says how many match.

**Votes**: a table with a row per bill, the member's vote in each committee beside their vote with the full House or Senate, each a badge (Badges, above) and its icon (committee or capitol), and "Carried this bill" under the
second when they did; five rows, the rest behind "Show all N". Past ten bills, the same search sits above it as "Find a vote", matching the bill's number and its whole summary, which the table shortens.

Who decides (`/people/`): two pills switch between **Who decides** (a white card per committee: its chairs and the people
with a role first, "The other N members" behind an arrow) and **All legislators** (House, Senate, Former members, with a
search and House, Senate, Democrats and Republicans filters). The address keeps the view (`#all`). Without JavaScript both views show, one after the
other, with no pills or filters. A row (`.person-row`) is the name, a grey line (party, chamber and district) and, to its right on a
desktop, what the list is about: in Who decides the 2025-26 and 2027 roles, each with its year tag; in All legislators the committees we have pages for; on a
committee page the title. The line between rows is drawn only below another row that shows, never above the first.

Committee page: breadcrumbs through Who decides and Committees, "In short" with what the committee does, **Members** in the latest session (chairs first; past ten others, behind
an arrow), earlier members behind an arrow, and **Education bills sent here**, five and then "Show all N", with the same search past ten bills.

Preview card: kind label with icon, title, one or two lines (a bill has three: what it does, its stage, its last action), actions. Desktop: a floating card on hover or focus.
Phone: a bottom sheet on first tap, with a full-width "Open document" / "Open page" button, "Close", and "Archived
copy" as a text link below when there is one. Topic cards show the topic's `summary`; every other kind is built from
its data row.

Inline analysis in a list of facts: a yellow highlight starting with **Our analysis:**. (STYLE.md, "Voice".)

Menu and footer (`chrome/`): Guides, Tools, Topics, Who decides (`src/_includes/menu.js`;
`adr/20261227-2221-header-menu-dropdowns.md`). Each has its icon, 20px, before its name; the entries inside have none. Above 1010px, Guides, Tools and Topics are buttons with a chevron, each opening a
360px white panel under the masthead: one line on what the group holds, each entry's name and a
short line, then **All guides** (or tools, topics). The Topics entries are the home page's "Go deeper" cards: same names, order, pages and words. One panel at a time; Escape, a click elsewhere or focus leaving the
nav closes it. The current section is underlined. Up to 1010px (where the links no longer fit on one row) they go behind
a **Menu** button in the masthead (white tab with an up chevron when open, `aria-expanded`, `aria-controls`), opening a
white list under the masthead: each group's heading links to its list page, its entries show by name, then Who decides,
a divider and **About this site**. Without JavaScript the names are plain links to the list pages.
The footer has a row of links (About this site, What's new, Questions or corrections? Tell us,
Contact: hello@oregonedtrail.org with the address shown as text, Data and code on GitHub), the one-line explainer
with pills, and "Run by Oregon public school parents. Text and data CC BY 4.0, code MIT, archived documents belong to their publishers (terms)", linking to `LICENSE-content.md`.

Feedback (`/feedback/`): one line and the email address, then Tally's form in a white card, then what happens to a
message. "About this page" on every page has a **Tell us** link to it. Each card on a topic page but In short has the
`question` icon, 20px Muted, at its bottom right, with "Question or correction? Tell us" beside it on hover or focus and
the section's name in the link for screen readers; the words don't show on touch screens. An icon without its word, at
the maintainer's request. Neither prints. Without JavaScript the form's frame is hidden and the link to Tally's page and the email address remain.

Home page (`home/`), built from `analysis/START.md`: a white top band (title, description, two buttons from START.md's
paragraph of links, the first one blue; an image paragraph
in START.md, `![alt](/assets/...)`, becomes an illustration to the right of the text, above it on phones); a
**Coming up** banner for the next dated row of `timeline.md`; **Start with a guide**, a card per guide with its step
count, reading time (200 words a minute), description and numbered steps; **Go deeper** as four cards from START.md's
entry points, with line icons, and an All topics link; **What's new** (latest three from `updates.csv`, each linking the pages it changed). Search is in the masthead. Text the
layout needs goes in START.md, cited, never in the template.

Search (`search/`, #159): the GOV.UK pattern. A search icon button at the right of the masthead, after a thin divider
(phones: next to Menu) opens a white panel under the masthead: "Search Oregon Ed Trail", a large field, a blue button
and the hint line. The button becomes a white Close tab with an X (`aria-expanded="true"`), focus moves to the field,
and Escape or Close shuts it. Without JavaScript it's a link to the search page. The search page has its own field,
the count in a live region, filter pills by kind with counts (All, Guides, Topics, People, Committees, Terms, Bills; the mockup's Documents pill waits until documents are indexed; `aria-current` on the active one; on phones they scroll
sideways), and one white card per result: kind label with icon, title link, one line (a topic's `summary`, a
person's office and area, a term's tooltip, else the matching passage with the term highlighted in `#fff4cc`). With no
results it says so and points to the topic list and Who decides. Results load 20 at a time; "Show more results" adds the next
20 and moves focus to the first of them.

Bars (`.viz-*` in `site.css`): `budgeted` is slate, `proposed` blue, `estimate` a pale fill with a deep-blue outline, `broad`
hatched and `added` dotted; each means something (STYLE.md names the figure kind in the label). `part-1` to `part-4`
only tell a stacked bar's parts apart: slate, pale grey, diagonal stripes, dots, each stacked bar outlined in deep blue
and its parts listed under it, so colour is never the only cue. A chart with no stacked bar (`.viz-rows`) puts each label on
its bar: rows 2px apart, a pale fill (`#cdd8e0` budgeted, `#cfe1f4` proposed, `#e6ecf5` for an estimate, as in stacked charts) with a 4px foot
line in Muted, Blue or Deep blue, 14px Ink labels (13px on phones), and the values in one column on the right. No gridlines there
(`adr/20261226-0142-labels-on-the-bars.md`). No green, red or party colours.

Every sentence must still read without the cards, pills and colours (STYLE.md). AA contrast for all text.
