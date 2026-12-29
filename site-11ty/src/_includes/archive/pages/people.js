// pattern: functional core
// The person pages and the Who decides page.

import { escapeHtml, STACK } from "../../../assets/html.js";
import { filterSponsoredBills, LIST } from "../bills.js";
import { findOwnStance } from "../data.js";
import { formatBothSources, truncate } from "../format.js";
import { Page, renderTable } from "../page.js";
import { renderBillRows } from "./bills.js";

// Our notes, and the generated files buildPeople (data.js) joins to them
const PEOPLE_FILES = [
  "analysis/people/people_notes.csv",
  "analysis/data/legislature/people.json",
  "analysis/data/legislature/legislative_memberships.json",
];
const PARTY = { D: "Democrat", R: "Republican", I: "Independent" };

// The education bills a legislator sponsored: school funding bills, then the rest behind "Show all"
export function renderSponsoredBills(ctx, person) {
  const all = filterSponsoredBills(ctx.tracked, person, ctx.people);
  if (!all.length) return "";
  const rows = all.map((t) => ({ ...t, facts: [t.role, ...t.votes] }));
  const funding = rows.filter((t) => t.b.funding);
  const rest = rows.slice(funding.length);
  const years = [...new Set(all.map((t) => t.session.slice(0, 4)))].sort();
  const sessions = `${new Intl.ListFormat("en-US").format(years)} session${years.length > 1 ? "s" : ""}`;
  const which = funding.length ? "School funding bills come first." : "None is marked as a school funding bill.";
  const more = funding.length ? `Show all ${all.length}: the other ${rest.length}` : `Show all ${all.length}`;
  return (
    `<h2>Bills sponsored</h2><p>${all.length} of the education bills in our <a href="${LIST}">bill tracker</a>, from the ${sessions}. ${which} ` +
    `Committee votes are shown; votes of the full House or Senate aren't.</p>` +
    (funding.length ? renderBillRows(ctx, funding) : "") +
    (rest.length ? `<details class="read-more"><summary>${more}</summary>${renderBillRows(ctx, rest)}</details>` : "")
  );
}

export function buildPeoplePages(ctx, pages) {
  const { mechanisms, people, positions, profiles, proposals, entities } = ctx;
  // Mechanism ids as the names of the topic pages they link to ("Changes:" / "On:" in a table)
  const mechLinks = (ids) =>
    ids
      .split(/;\s*/)
      .filter(Boolean)
      .map((id) => {
        const m = mechanisms.find((r) => r.id === id);
        return m ? `<a href="/topics/${escapeHtml(m.page)}/">${escapeHtml(m.name)}</a>` : escapeHtml(id);
      })
      .join(", ");
  for (const person of people) {
    const id = `person:${person.id}`;
    const e = entities[id];
    const p = new Page(ctx, id, e.url, e.title);
    const file = `analysis/people/${person.id}.md`;
    const has = !!profiles[person.id];
    // A profile's front matter holds its <title> and description; a person without one gets both from their row (buildPeople in data.js) below
    const { data: fm, content } = has ? profiles[person.id] : { data: {}, content: `# ${e.title}\n` };
    const text = content.replace(/^Official page: .*\n/m, "");
    const [h1, ...rest] = text.split("\n");
    // A proposal's own same-day stance shows once, in the proposal's row (findOwnStance)
    const props = proposals
      .filter((r) => r.proposed_by.split(/;\s*/).includes(person.id))
      .map((r) => ({ r, own: findOwnStance(positions, r) }));
    const merged = new Set(props.map((x) => x.own));
    const pos = positions.filter((r) => r.actor === person.id && !merged.has(r));
    let gen = "";
    if (pos.length)
      gen +=
        `\n\n## Positions\n\n${STACK}\n` +
        renderTable(
          ["On", "Date", "Position", "Venue", "Source"],
          pos.map((r) => [mechLinks(r.mechanisms), escapeHtml(r.date), escapeHtml(r.stance), r.venue, r.source]),
        );
    if (props.length)
      gen +=
        `\n\n## Proposals\n\n${STACK}\n` +
        renderTable(
          ["Changes", "Date", "Proposal", "Amount", "Source"],
          props.map(({ r, own }) => [
            mechLinks(r.mechanisms),
            escapeHtml(r.date),
            escapeHtml(own ? own.stance : r.proposal),
            escapeHtml(r.amount),
            own ? formatBothSources(r.source, own.source) : r.source,
          ]),
        );
    p.body = p.render(
      [h1, "", "<!--summary-->", ...rest].join("\n") +
        (has ? "" : `\n\n<p class="box no-profile">We don't have a profile of this person yet.</p>`) +
        gen,
      `people/${person.id}.md`,
    );
    p.body += renderSponsoredBills(ctx, person);
    // People get a factual card from their row, never a prose summary
    const r = person;
    const office = [r.office + (r.district ? `, District ${r.district}` : ""), PARTY[r.party] || r.party]
      .filter(Boolean)
      .join(" · ");
    const cites = p.render(r.source, "people/people_notes.csv").replace(/^<p>|<\/p>\n?$/g, "");
    p.personCard =
      `<section class="box person-card" aria-label="Office and role"><p class="pc-office">${escapeHtml(office)}</p>${r.area ? `<p>${escapeHtml(r.area)}</p>` : ""}` +
      (r.role_2027
        ? `<p><span class="year">2027</span><span class="vh">: </span> ${escapeHtml(r.role_2027)}</p>`
        : "") +
      `<p class="pc-more">${[r.role_2025_26 && `2025-26: ${escapeHtml(r.role_2025_26)}`, r.official_page && `<a href="${escapeHtml(r.official_page)}">Official page</a>`].filter(Boolean).join(" · ")}</p>` +
      `<p class="pc-src">Sources: ${cites}</p></section>`;
    p.line = [office, r.area].filter(Boolean).join(" · ");
    Object.assign(p, {
      seo: fm.title?.trim(),
      description:
        fm.description?.trim() ||
        truncate(
          (
            `${e.title} (${[PARTY[r.party], r.district && `${r.office.split(" ")[0]} District ${r.district}`, r.area].filter(Boolean).join(", ") || r.office}): ` +
            `${r.role_2025_26 || r.role_2027}. Their part in Oregon's school budget, cited.`
          )
            .replace(/\bN\/NE\b/g, "North and Northeast")
            .replace(/\bS\/SW\b/g, "South and Southwest"),
          160,
        ),
    });
    p.sourceFile = has ? file : PEOPLE_FILES;
    p.stub = !has;
    pages.push(p);
  }

  const who = new Page(ctx, "who", "/who-decides/", "Who decides");
  who.body =
    who.render(
      `# Who decides

The Governor proposes a budget; the Legislature's Ways and Means committee writes the final one. These are the
people with a role in Oregon's school budget, with their stances and proposals on their pages.`,
      "who-decides.md",
    ) +
    renderTable(
      ["Name", "Office", "Area", "Role 2025-26", "Role 2027"],
      people.map((r) => [
        `<a href="/people/${r.id}/" data-card="person:${r.id}">${escapeHtml(r.name)}</a>`,
        escapeHtml(
          [r.office, r.district && `District ${r.district}`, r.party && `(${r.party})`].filter(Boolean).join(" "),
        ),
        escapeHtml(r.area),
        escapeHtml(r.role_2025_26),
        escapeHtml(r.role_2027),
      ]),
    );
  people.forEach((r) => {
    who.refs.add(`person:${r.id}`);
    who.card(`person:${r.id}`, entities[`person:${r.id}`]);
  });
  who.sourceFile = PEOPLE_FILES;
  Object.assign(who, {
    seo: "Who decides Oregon's K-12 budget",
    description:
      "Gov. Kotek and the Oregon legislators who write the school budget: Ways and Means co-chairs and the Education Subcommittee, with their roles.",
  });
  pages.push(who);
}
