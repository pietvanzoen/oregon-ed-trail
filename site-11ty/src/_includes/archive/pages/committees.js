// pattern: functional core
// The committees with a row in committee_notes.csv: their list and a page for each.

import { escapeHtml } from "../../../assets/html.js";
import { formatSession, isSentTo, LIST } from "../bills.js";
import { getRank, isLead, sortByLastName } from "../data.js";
import { formatRole, getStatus } from "../entities.js";
import { Page } from "../page.js";
import { renderBillRows } from "./bills.js";
import { formatSeat, renderBadge, renderPersonList, renderPersonRow } from "./people.js";

const FILES = [
  "analysis/committee_notes.csv",
  "analysis/data/legislature/committees.json",
  "analysis/data/legislature/committee_memberships.json",
];
const SHOWN = 5; // bills shown before "Show all"
const FEW = 10; // members past the chairs shown without a closed box
const LISTS = new Intl.ListFormat("en-US");

function toCapital(text) {
  return text[0].toUpperCase() + text.slice(1);
}

// "24 members: 14 Democrats and 10 Republicans; 12 from the House and 12 from the Senate"
export function formatMakeup(members) {
  const count = (key, value) => members.filter((m) => m.seat[key] === value).length;
  const say = (parts) =>
    LISTS.format(parts.filter(([n]) => n).map(([n, one, many]) => `${n} ${n === 1 ? one : many || one}`));
  const parties = say([
    [count("party", "D"), "Democrat", "Democrats"],
    [count("party", "R"), "Republican", "Republicans"],
    [count("party", "I"), "Independent", "Independents"],
  ]);
  const chambers = [
    [count("chamber", "House"), "from the House"],
    [count("chamber", "Senate"), "from the Senate"],
  ];
  const both = chambers.every(([n]) => n) ? `; ${say(chambers)}` : "";
  return `${members.length} ${members.length === 1 ? "member" : "members"}: ${parties}${both}`;
}

// Who sat on it in an earlier session but isn't on it now: { person, seat, title, sessions }, with their last seat there
// and the highest place they held
export function filterEarlierMembers([now, ...before]) {
  const current = new Set(now.members.map((m) => m.person.id));
  const past = new Map();
  for (const { session, members } of before)
    for (const m of members) {
      if (current.has(m.person.id)) continue;
      const seen = past.get(m.person.id);
      if (!seen) past.set(m.person.id, { ...m, sessions: [session] });
      else {
        seen.sessions.unshift(session);
        if (getRank(m.title) < getRank(seen.title)) seen.title = m.title;
      }
    }
  return sortByLastName([...past.values()].map((m) => m.person)).map((person) => past.get(person.id));
}

function renderMembers(ctx, p, { sessions }) {
  const [now] = sessions;
  const rows = (members) =>
    renderPersonList(
      members.map(({ person, seat, title }) =>
        renderPersonRow(ctx, p, person, {
          line: formatSeat(seat),
          role: title === "Member" ? "" : `<strong>${escapeHtml(toCapital(formatRole(title)))}</strong>`,
        }),
      ),
    );
  const leads = now.members.filter((m) => isLead(m.title));
  const rest = now.members.filter((m) => !isLead(m.title));
  const past = filterEarlierMembers(sessions).map((m) =>
    renderPersonRow(ctx, p, m.person, {
      line: formatSeat(m.seat),
      badge: m.person.former ? renderBadge(getStatus(m.person).text, "former") : "",
      role: escapeHtml(
        `${isLead(m.title) ? `${toCapital(formatRole(m.title))}. ` : ""}Listed in the ${LISTS.format(m.sessions.map(formatSession))}`,
      ),
    }),
  );
  return (
    `<h2>Members in the ${formatSession(now.session)}</h2><p>${formatMakeup(now.members)}.</p>` +
    (rest.length > FEW
      ? `${rows(leads)}<details class="past-box"><summary>The other ${rest.length} members</summary>${rows(rest)}</details>`
      : rows(now.members)) +
    (past.length
      ? `<details class="past-box"><summary>Earlier members since 2023 (${past.length})</summary>${renderPersonList(past)}</details>`
      : "")
  );
}

export function renderCommitteeBills(ctx, code) {
  const sent = ctx.tracked
    .filter((t) => isSentTo(t.b, code))
    .sort((x, y) => y.b.funding - x.b.funding)
    .map((t) => ({ ...t, facts: [] }));
  const heading = "<h2>Education bills sent here</h2>";
  const tracker = `<a href="${LIST}">bill tracker</a>`;
  if (!sent.length) return `${heading}<p>None of the bills in our ${tracker} was sent to this committee.</p>`;
  const laws = sent.filter((t) => t.b.status === "law").length;
  const years = [...new Set(sent.map((t) => t.session.slice(0, 4)))].sort();
  const rest = sent.slice(SHOWN);
  return (
    `${heading}<p>${sent.length} of the bills in our ${tracker} ${sent.length === 1 ? "was" : "were"} sent here in ${LISTS.format(years)}, and ${laws || "none"} became law. School funding bills come first, then the latest to move.</p>` +
    renderBillRows(ctx, sent.slice(0, SHOWN)) +
    (rest.length
      ? `<details class="read-more"><summary>Show all ${sent.length}: the other ${rest.length}</summary>${renderBillRows(ctx, rest)}</details>`
      : "")
  );
}

function buildCommitteePage(ctx, pages, c) {
  const p = new Page(ctx, `committee:${c.code}`, c.url, c.short);
  Object.assign(p, {
    summary: c.what,
    summaryHtml: p.render(`${c.what} ${c.source}`, "committee_notes.csv"),
    boxes: true,
    sourceFile: FILES,
    line: c.what, // in search results
    description: `What the ${c.short} does for Oregon schools, who sits on it and the education bills sent to it since 2023.`,
  });
  p.body = renderMembers(ctx, p, c) + renderCommitteeBills(ctx, c.code);
  pages.push(p);
}

function buildCommitteeList(ctx, pages) {
  const p = new Page(ctx, "committees", "/committees/", "Committees");
  const rows = ctx.committees.map((c) => {
    const [{ session, members }] = c.sessions;
    const leads = members.filter((m) => /^(Co-)?Chair$/.test(m.title));
    const names = leads.map(({ person }) => {
      p.card(`person:${person.id}`, ctx.entities[`person:${person.id}`]);
      return `<a href="/people/${person.id}/" data-card="person:${person.id}">${escapeHtml(person.name)}</a>`;
    });
    p.card(`committee:${c.code}`, ctx.entities[`committee:${c.code}`]);
    const n = ctx.tracked.filter((t) => isSentTo(t.b, c.code)).length;
    return (
      `<li class="person-row"><p class="person-name"><a class="list-link" href="${c.url}" data-card="committee:${c.code}">${escapeHtml(c.short)}</a></p>` +
      `<p class="person-line">${members.length} members in the ${formatSession(session)} · ${n} education ${n === 1 ? "bill" : "bills"} since 2023</p>` +
      `<p class="person-role">${names.length > 1 ? "Co-chairs" : "Chair"}: ${LISTS.format(names)}</p></li>`
    );
  });
  p.body =
    `<p>The committees that write Oregon's school budget or take up school and tax bills. The people on them are under <a href="/people/">Who decides</a>.</p>` +
    `<section class="box" aria-label="Committees">${renderPersonList(rows)}</section>`;
  Object.assign(p, {
    sourceFile: FILES,
    seo: "Oregon legislative committees on schools",
    description:
      "The committees of the Oregon Legislature that decide the school budget, school policy and taxes, with their chairs and the education bills sent to each.",
    crumbs: [
      ["Home", "/"],
      ["Who decides", "/people/"],
    ],
  });
  pages.push(p);
}

export function buildCommitteePages(ctx, pages) {
  buildCommitteeList(ctx, pages);
  for (const c of ctx.committees) buildCommitteePage(ctx, pages, c);
}
