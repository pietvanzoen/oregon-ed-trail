# The header menu opens short lists of guides, tools and topic groups

Status: accepted (2026-12-27, PR #629)

Update (2026-12-28, PR #632): the maintainer asked that Topics list the home page's four "Go deeper" cards
(`analysis/START.md`), the 2027-29 budget included, each opening its card's page. Before, it listed the three topic
groups, each opening its section of `/topics/`.

## Context
The menu linked four list pages, so a guide or the calculator was two page loads away and its name showed only on the
list. The maintainer asked for a menu that names them, chose dropdowns from four mockups on Dec. 27, 2026, and asked
for a line saying how guides and topics differ. An icon per tool was built first; on seeing it, the maintainer asked
for icons on the top level instead.

## Decision
Guides, Tools and Topics are buttons that open a panel naming every guide, every tool and the three topic groups; Who
decides stays a link. Panels open on click, not hover, and follow the W3C's disclosure navigation, without the ARIA
menu role. On phones the Menu button shows all the names at once. The guides come from their files, so a new one
appears by itself; its `menu` front matter is the line under its name. Guides, Tools, Topics
and Who decides carry an icon each, an exception to "no icons in navigation"
(`20261210-1924-one-icon-per-meaning.md`); the entries inside carry none. The icons widen the row, so the Menu button
takes over at 1010px instead of 940px.

## Options weighed
- **Dropdowns (chosen)**: every guide and tool one step from any page, at the same header height. The names stay hidden
  until a panel opens, and the list pages take one more click on wide screens.
- **One Menu button at every width**: room for every topic, but it hides the whole menu on desktop, which
  [Nielsen Norman Group's tests](https://www.nngroup.com/articles/hamburger-menus/) found slower.
- **Direct links to two guides and two tools**: one click, but no room for the timeline or a third guide.
- **A second row of popular pages**: one click, but 44px more header on every page and two menus to read.

## Revisit when
Guides or Tools reaches six entries, or page views show readers still going through `/guides/` and `/tools/`.
