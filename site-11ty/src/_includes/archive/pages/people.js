// pattern: functional core
// The person pages and the list of people: who decides, and every legislator.

import { escapeHtml, STACK } from "../../../assets/html.js";
import { renderIcon } from "../../icons.js";
import {
  CHAMBER,
  filterSponsoredBills,
  filterVotes,
  formatBillNumber,
  formatSession,
  getBillUrl,
  getSessionSlug,
  LIST,
} from "../bills.js";
import { filterSeats, findOwnStance, isLead, sortByLastName } from "../data.js";
import { formatKeyRoles, formatLeadRoles, formatRole, getStatus } from "../entities.js";
import { formatApDate, formatBothSources, truncate } from "../format.js";
import { Page, renderTable } from "../page.js";
import { renderBillRows, renderBillSearch, renderDraftNumber } from "./bills.js";
import { renderQuotes } from "./quotes.js";

// Our notes, and the generated files buildPeople (data.js) joins to them
const PEOPLE_FILES = [
  "analysis/people/people_notes.csv",
  "analysis/data/legislature/people.json",
  "analysis/data/legislature/legislative_memberships.json",
  "analysis/data/legislature/committee_memberships.json",
];
const PARTY = { D: "Democrat", R: "Republican", I: "Independent" };

// "2023, 2024, and 2025 sessions"
function formatSessions(bills) {
  const years = [...new Set(bills.map((t) => t.session.slice(0, 4)))].sort();
  return `${new Intl.ListFormat("en-US").format(years)} session${years.length > 1 ? "s" : ""}`;
}

// The education bills a legislator sponsored: school funding bills, then the rest behind "Show all"
export function renderSponsoredBills(ctx, person) {
  const all = filterSponsoredBills(ctx.tracked, person);
  if (!all.length) return "";
  const rows = all.map((t) => ({ ...t, facts: [t.role] }));
  const funding = rows.filter((t) => t.b.funding);
  const rest = rows.slice(funding.length);
  const which = funding.length ? "School funding bills come first." : "None is marked as a school funding bill.";
  const more = funding.length ? `Show all ${all.length}: the other ${rest.length}` : `Show all ${all.length}`;
  return (
    `<h2>Bills sponsored</h2><p>${all.length} of the education bills in our <a href="${LIST}">bill tracker</a>, from the ${formatSessions(all)}. ${which}</p>` +
    renderBillSearch(rows) +
    (funding.length ? renderBillRows(ctx, funding) : "") +
    (rest.length ? `<details class="read-more"><summary>${more}</summary>${renderBillRows(ctx, rest)}</details>` : "")
  );
}

const FIRST_VOTES = 5;
const VOTE = { Aye: "Yes", Nay: "No", "Excused for Business": "Excused" };
// A summary cut to fit the table, with its full text for "Find a vote"
function renderShortSummary(text) {
  const short = truncate(text, 110);
  return short === text ? escapeHtml(text) : `<span data-full="${escapeHtml(text)}">${escapeHtml(short)}</span>`;
}
const VOTE_STATE = { Aye: "yes", Nay: "no" };
function renderVote({ kind, date }, icon, where) {
  const badge = renderBadge(VOTE[kind] || kind, VOTE_STATE[kind] || "away");
  return `<span class="vote">${badge} ${renderIcon(icon)} ${escapeHtml(where)}, ${formatApDate(date)}</span>`;
}
// "Education" for "House Committee on Education"; a conference committee keeps its whole name
function formatShortCommittee(name) {
  return name.replace(/^(House|Senate|Joint) Committee on /, "");
}
function renderVoteTable(ctx, bills) {
  const rows = bills.map(({ id, session, b, committee, floor, carried }) => [
    `<a href="${getBillUrl(session, b.bill)}"${renderDraftNumber(b)}>${formatBillNumber(b.bill)} (${getSessionSlug(session)})</a>`,
    renderShortSummary(ctx.texts[id]?.name || b.catch_line),
    committee.map((v) => renderVote(v, "committee", formatShortCommittee(v.committee))).join(" ") || "None listed",
    (floor ? renderVote(floor, "capitol", CHAMBER[floor.chamber]) : "None listed") +
      (carried ? " <strong>Carried this bill</strong>" : ""),
  ]);
  return STACK + renderTable(["Bill", "Summary", "In committee", "Full chamber"], rows);
}
// "118 yes, 0 no and 14 absent or excused"
function formatTally(votes) {
  const count = (kind) => votes.filter((v) => v.kind === kind).length;
  const [yes, no] = [count("Aye"), count("Nay")];
  const other = votes.length - yes - no;
  return other ? `${yes} yes, ${no} no and ${other} absent or excused` : `${yes} yes and ${no} no`;
}
const CARRIER_SOURCE = "[SRC:legislature/process/legislative-glossary_page.html]";
// How a legislator voted on each education bill, in committee and with the full House or Senate, and the ones they
// carried: the first five, then the rest behind "Show all"
export function renderVotes(ctx, p, person) {
  const all = filterVotes(ctx.tracked, person, ctx.stages);
  if (!all.length) return "";
  const floor = all.flatMap((t) => t.floor || []);
  const carried = all.filter((t) => t.carried).length;
  const intro = [
    `${all.length} of the education bills in our [bill tracker](${LIST}), from the ${formatSessions(all)}, came to a vote in a committee they sat on, the full House or Senate, or both.`,
    floor.length && `With the full chamber: ${formatTally(floor)}.`,
    carried &&
      `They carried ${carried} of the bills: a committee's chair picks the carrier, who explains a bill on the floor, speaks for it and answers questions. ${CARRIER_SOURCE}`,
  ].filter(Boolean);
  const how =
    "School funding bills come first, then the newest votes. If a bill came back to the full chamber for another vote, their last yes or no is shown. Votes there on motions aren't included.";
  const rest = all.slice(FIRST_VOTES);
  return (
    `<h2>Votes</h2>${p.render(`${intro.join(" ")}\n\n${how}`, "people/people_notes.csv")}` +
    // most members voted on most bills, so in the site search every bill would find the whole Legislature
    `<div class="votes" data-pagefind-ignore>${renderBillSearch(all, "vote", ".votes tbody tr")}${renderVoteTable(ctx, all.slice(0, FIRST_VOTES))}` +
    (rest.length
      ? `<details class="read-more"><summary>Show all ${all.length}: the other ${rest.length}</summary>${renderVoteTable(ctx, rest)}</details>`
      : "") +
    "</div>"
  );
}

// "Democrat, House District 50"
export function formatSeat({ party, chamber, district }) {
  return `${PARTY[party] || party}, ${chamber} District ${district}`;
}

// One committee in a legislator's list: linked when it has a page, and a subcommittee says of what
function renderCommittee(ctx, p, { code, title }) {
  const role = title === "Member" ? "" : `, <strong>${escapeHtml(formatRole(title))}</strong>`;
  const page = ctx.committees.find((c) => c.code === code);
  if (page) {
    p.card(`committee:${code}`, ctx.entities[`committee:${code}`]);
    return `<li><a href="${page.url}" data-card="committee:${code}">${escapeHtml(page.short)}</a>${role}</li>`;
  }
  const getRow = (id) => ctx.legislature.committees.find((c) => c.code === id);
  const { name, parent } = getRow(code);
  return `<li>${escapeHtml(name)}${parent ? ` (${escapeHtml(getRow(parent).name)})` : ""}${role}</li>`;
}

// A legislator's latest seat and committees, with earlier sessions in a closed box
export function renderSeats(ctx, p, person) {
  if (!person.seats.length) return "";
  const rank = ({ code }) => ctx.committees.findIndex((c) => c.code === code) + 1 || Infinity; // ours first
  const renderSeat = (seat) => {
    const li = seat.committees.toSorted((a, b) => rank(a) - rank(b) || 0).map((c) => renderCommittee(ctx, p, c));
    return `<h3>In the ${formatSession(seat.session)}: ${escapeHtml(formatSeat(seat))}</h3>${li.length ? `<ul>${li.join("")}</ul>` : "<p>No committees listed.</p>"}`;
  };
  const seats = filterSeats(person).toReversed();
  // the newest session, and the last one that lists committees if it doesn't yet; only that one for someone who has left
  const last = Math.max(
    seats.findIndex((s) => s.committees.length),
    0,
  );
  const shown = seats.slice(person.former ? last : 0, last + 1);
  const before = seats.slice(last + 1);
  const past = before.length
    ? `<details class="read-more"><summary>Earlier sessions since 2023 (${before.length})</summary>${before.map(renderSeat).join("")}</details>`
    : "";
  return `<h2>Seat and committees</h2>${shown.map(renderSeat).join("")}${past}`;
}

// One person in a list: their name, a line under it and what they do
export function renderPersonRow(ctx, p, person, { line, role = "", tags }) {
  const id = `person:${person.id}`;
  p.card(id, ctx.entities[id]);
  return (
    `<li class="person-row"${tags ? ` data-tags="${tags.join(" ")}"` : ""}><p class="person-name"><a class="list-link" href="/people/${person.id}/" data-card="${id}">${escapeHtml(person.name)}</a>${person.former ? ` ${renderBadge(getStatus(person).text, "former")}` : ""}</p>` +
    `<p class="person-line">${escapeHtml(line)}</p>${role ? `<p class="person-role">${role}</p>` : ""}</li>`
  );
}
function renderListBox(id, heading, count, html) {
  return `<section class="box person-group" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${heading} <span class="bill-count">${count}</span></h2>${html}</section>`;
}
export function renderPersonList(rows) {
  return `<ul class="person-list">${rows.join("")}</ul>`;
}

// The committees that decide the school budget and school policy, in the order the list shows them
const DECIDING = ["JWM", "JWMED", "HED", "SED"];
// Who decides: the Governor and the department, each deciding committee, then anyone else with a row in people_notes.csv
function renderDeciders(ctx, p) {
  const render2025 = (r) =>
    r.role_2025_26 && r.role_2025_26 !== r.office && `<span class="year">2025-26</span> ${escapeHtml(r.role_2025_26)}`;
  const render2027 = (r) => r.role_2027 && `<span class="year">2027</span> ${escapeHtml(r.role_2027)}`;
  const shown = new Set(); // people under a committee
  const listed = new Set(); // the sessions those lists are from
  const committees = DECIDING.map((code) => {
    const { short, url, sessions } = ctx.committees.find((c) => c.code === code);
    const [{ session, members }] = sessions;
    const year = formatSession(session).replace(/ (session|interim)$/, "");
    listed.add(formatSession(session));
    const [first, rest] = [[], []];
    for (const { person, seat, title } of members) {
      shown.add(person.id);
      const lead = isLead(title) && `<span class="year">${year}</span> ${escapeHtml(formatRole(title))}`;
      const now = lead || (person.role_2025_26 !== `${short} member` && render2025(person));
      const role = [now, render2027(person)].filter(Boolean).join("<br>");
      (lead || person.noted ? first : rest).push(renderPersonRow(ctx, p, person, { line: formatSeat(seat), role }));
    }
    const more = rest.length
      ? `<details class="read-more"><summary>The other ${rest.length === 1 ? "member" : `${rest.length} members`}</summary>${renderPersonList(rest)}</details>`
      : "";
    p.card(`committee:${code}`, ctx.entities[`committee:${code}`]);
    const heading = `<a href="${url}" data-card="committee:${code}">${escapeHtml(short)}</a>`;
    return renderListBox(code.toLowerCase(), heading, members.length, renderPersonList(first) + more);
  });
  const others = ctx.people.filter((r) => r.noted && !shown.has(r.id));
  const isMember = (r) => /^(House|Senate)/.test(r.office);
  const renderOthers = (id, heading, people) =>
    people.length
      ? renderListBox(
          id,
          heading,
          people.length,
          renderPersonList(
            people.map((r) => {
              const line = r.seats.length ? formatSeat(r.seats.at(-1)) : r.office;
              return renderPersonRow(ctx, p, r, {
                line,
                role: [render2025(r), render2027(r)].filter(Boolean).join("<br>"),
              });
            }),
          ),
        )
      : "";
  return (
    renderOthers(
      "offices",
      "Governor and state education leaders",
      others.filter((r) => !isMember(r)),
    ) +
    committees.join("") +
    renderOthers("others", "Other legislators with a role", others.filter(isMember)) +
    `<p class="box-note">Committee members are as the Legislature listed them for the ${new Intl.ListFormat("en-US").format(listed)}. Someone on two committees is listed under both.</p>`
  );
}

// Every legislator since 2023, by chamber, with those who have left last
function renderLegislators(ctx, p) {
  const now = formatSession(ctx.sessions.at(-1));
  const all = sortByLastName(ctx.people.filter((r) => r.seats.length));
  const renderRow = (r) => {
    const seat = r.seats.at(-1);
    const n = filterSponsoredBills(ctx.tracked, r).length;
    const line = [
      formatSeat(seat),
      r.former && `last listed in the ${formatSession(seat.session)}`,
      `${n} ${n === 1 ? "bill" : "bills"}`,
    ];
    return renderPersonRow(ctx, p, r, {
      line: line.filter(Boolean).join(" · "),
      role: r.former ? "" : escapeHtml(formatKeyRoles(r, ctx.committees).join("; ")),
      tags: [seat.chamber.toLowerCase(), { D: "dem", R: "rep" }[seat.party]].filter(Boolean),
    });
  };
  const renderGroup = (id, heading, people) =>
    people.length ? renderListBox(id, heading, people.length, renderPersonList(people.map(renderRow))) : "";
  const inOffice = all.filter((r) => !r.former);
  const button = (tag, label) =>
    `<li><button type="button" data-filter="${tag}" aria-pressed="false">${label}</button></li>`;
  return (
    `<div class="person-filter" hidden><p class="list-filter"><label for="person-q">Find a legislator</label><span class="bill-q-box">${renderIcon("search")}<input id="person-q" type="search" autocomplete="off" placeholder="Name, district or committee"></span></p>` +
    `<div class="filters quote-filter" role="group" aria-label="Filter legislators"><ul>${button("house", "House")}${button("senate", "Senate")}${button("dem", "Democrats")}${button("rep", "Republicans")}</ul></div>` +
    `<p class="list-filter-n" id="person-n" aria-live="polite"></p></div>` +
    renderGroup(
      "house",
      "House",
      inOffice.filter((r) => r.office === "House"),
    ) +
    renderGroup(
      "senate",
      "Senate",
      inOffice.filter((r) => r.office === "Senate"),
    ) +
    renderGroup(
      "former",
      "Former members",
      all.filter((r) => r.former),
    ) +
    `<p class="box-note">Members are as the Legislature listed them for the ${now}. The bills are the ones each member sponsored of those in our <a href="${LIST}">bill tracker</a>.</p>`
  );
}

function buildPeopleList(ctx, pages) {
  const p = new Page(ctx, "who", "/people/", "Who decides");
  const button = (view, label, on) =>
    `<li><button type="button" data-view="${view}" aria-pressed="${on}">${label}</button></li>`;
  p.body =
    `<p>The Governor proposes a budget; the Legislature's Ways and Means Committee writes the final one. What each committee does is on its page, under <a href="/committees/">committees</a>.</p>` +
    `<div class="filters quote-filter person-views" role="group" aria-label="Which people to show" hidden><ul>${button("who", "Who decides", true)}${button("all", "All legislators", false)}</ul></div>` +
    `<div id="view-who">${renderDeciders(ctx, p)}</div>` +
    `<div id="view-all">${renderLegislators(ctx, p)}</div>`;
  Object.assign(p, {
    sourceFile: [...PEOPLE_FILES, "analysis/committee_notes.csv"],
    module: "people",
    seo: "Who decides Oregon's K-12 budget",
    description:
      "The people who write Oregon's school budget, by committee, and every Oregon legislator since 2023 with their district, committees and school bills.",
  });
  pages.push(p);
}

// Search and link-preview text for someone with no profile
function formatPersonDescription(person, title) {
  const { office, party, district, area } = person;
  const held = person.former && [getStatus(person).text.toLowerCase(), PARTY[party], `District ${district}`];
  const seat = held || [PARTY[party], district && `${office.split(" ")[0]} District ${district}`, area].filter(Boolean);
  const role = person.role_2025_26 || person.role_2027;
  const text = role
    ? `${role}. Their part in Oregon's school budget, cited.`
    : "committees since 2023 and the education bills they sponsored in the Oregon Legislature.";
  return truncate(
    `${title} (${seat.join(", ") || office}): ${text}`
      .replace(/\bN\/NE\b/g, "North and Northeast")
      .replace(/\bS\/SW\b/g, "South and Southwest"),
    160,
  );
}

function renderBadge(text, state) {
  return `<span class="badge is-${state}">${escapeHtml(text)}</span>`;
}

// The link says whose site it opens
function renderOfficialLink(url) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const site = host === "oregonlegislature.gov" ? "the Legislature's site" : host;
  return `<a href="${escapeHtml(url)}">Official page on ${escapeHtml(site)}</a>`;
}

// Office and role, at the top of a person's page
function renderPersonCard(ctx, p, r) {
  const office = formatOffice(r);
  const latest = r.seats.at(-1);
  const cites = r.source && p.render(r.source, "people/people_notes.csv").replace(/^<p>|<\/p>\n?$/g, "");
  const more = [
    r.role_2025_26 && `2025-26: ${escapeHtml(r.role_2025_26)}`,
    r.official_page && !r.former && renderOfficialLink(r.official_page),
  ].filter(Boolean);
  const status = getStatus(r);
  const roles = formatLeadRoles(r, ctx.committees, ctx.sessions.at(-1));
  const badges = [renderBadge(status.text, status.state), ...roles.map((role) => renderBadge(role, "role"))];
  const lines = [
    office !== status.text && `<p class="pc-office">${escapeHtml(office)}</p>`,
    r.area && `<p>${escapeHtml(r.area)}</p>`,
    r.former && `<p>Last listed in the ${formatSession(latest.session)}</p>`,
    r.role_2027 && `<p><span class="year">2027</span><span class="vh">: </span> ${escapeHtml(r.role_2027)}</p>`,
    more.length && `<p class="pc-more">${more.join(" · ")}</p>`,
    cites
      ? `<p class="pc-src">Sources: ${cites}</p>`
      : `<p class="pc-more">From the <a href="https://www.oregonlegislature.gov/citizen_engagement/Pages/data.aspx">Legislature's open data</a></p>`,
  ];
  return `<section class="box person-card" aria-label="Office and role"><p class="badges">${badges.join(" ")}</p>${lines.filter(Boolean).join("")}</section>`;
}
function formatOffice(r) {
  if (r.former) return `Held ${r.office} District ${r.district} · ${PARTY[r.party] || r.party}`;
  return [r.office + (r.district ? `, District ${r.district}` : ""), PARTY[r.party] || r.party]
    .filter(Boolean)
    .join(" · ");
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
    p.body = p.render([h1, "", "<!--summary-->", ...rest].join("\n") + gen, `people/${person.id}.md`);
    const said = renderQuotes(
      p,
      ctx.quotes.filter((q) => q.person === person.id),
      { named: false },
    );
    if (said) p.body += `<h2>In their words</h2>${said}`;
    p.body += renderSeats(ctx, p, person) + renderSponsoredBills(ctx, person) + renderVotes(ctx, p, person);
    // People get a factual card, never a prose summary
    p.personCard = renderPersonCard(ctx, p, person);
    p.line = [formatOffice(person), person.area].filter(Boolean).join(" · ");
    Object.assign(p, {
      seo: fm.title?.trim(),
      description: fm.description?.trim() || formatPersonDescription(person, e.title),
      boxes: true,
    });
    p.sourceFile = has ? file : PEOPLE_FILES;
    p.stub = !has;
    pages.push(p);
  }
  buildPeopleList(ctx, pages);
}
