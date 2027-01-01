// pattern: functional core
// The bills tracker: the sessions (/bills/), each session's education bills grouped by step (/bills/2026/)
// and a page for every bill.
// The logic is in ../bills.js; the data in analysis/data/bills/ and, for the bills we write about, analysis/bills/;
// a session with no bills yet takes its dates from analysis/data/budget_calendar.csv and its drafts from bill_drafts.csv.

import { formatBills, formatShowAll, SHOWN } from "../../../assets/bill-filter-core.js";
import { escapeHtml } from "../../../assets/html.js";
import { renderIcon } from "../../icons.js";
import {
  buildBillList,
  buildSponsorLine,
  CHAMBER,
  canVoteAgain,
  computeSteps,
  computeTally,
  filterMainActions,
  findActionIcon,
  findMember,
  findParty,
  findSponsors,
  formatBillNumber,
  formatDocumentName,
  formatMeeting,
  formatMember,
  formatNext,
  formatOutcome,
  formatPill,
  formatSession,
  formatStop,
  formatWhere,
  getBillUrl,
  getListUrl,
  getMechanisms,
  getSessionLength,
  getSessionSlug,
  isDead,
  isFinished,
  isOver,
  isSentTo,
  LIST,
  PATH,
  STATUS,
  sortDocuments,
} from "../bills.js";
import { formatLastFirst } from "../data.js";
import { formatApAnyDate, formatApDate, truncate } from "../format.js";
import { Page } from "../page.js";
import { renderQuotes } from "./quotes.js";

const ALERTS = "https://www.oregonlegislature.gov/citizen_engagement/Pages/e-Subscribe.aspx";

function getOlisUrl(session, id) {
  return `https://olis.oregonlegislature.gov/liz/${session}/Measures/Overview/${id}`;
}
// "Feb. 19", for lists where every date is in the session's year
function formatDay(iso, session) {
  return formatApDate(iso).replace(`, ${session.slice(0, 4)}`, "");
}

const MARK = {
  done: '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><path d="M7 12h10"/></svg>',
  late: '<svg viewBox="0 0 24 24"><path d="M12 6v7M12 17v.5"/></svg>',
};
const SAY = {
  done: "done",
  now: "now here",
  late: "past the deadline here",
  todo: "not reached",
};
const SHOW = { now: "Now here", late: "Past deadline" };
// The steps: a tick, a ring, a bar or an exclamation mark in a square says the state, and so does hidden text.
// big: the bill page's, with dates
function renderTrack({ session, stages }, b, big) {
  const ended = formatPill(b, stages); // "Died", "Voted down" or "Vetoed", for the step where it did
  const li = computeSteps(b, stages).map(({ name, state, date }) => {
    const show = state === "stop" ? ended : SHOW[state];
    const mark = `<span class="bill-mark" aria-hidden="true">${MARK[state] || ""}</span>`;
    const under = big ? `<span class="bill-date">${date ? formatDay(date, session) : show || ""}</span>` : "";
    const say = big && show ? "" : `<span class="vh">: ${SAY[state] || `${ended.toLowerCase()} here`}</span>`; // the line under it says so
    return `<li class="is-${state}">${mark}<span class="bill-step">${name}${say}</span>${under}</li>`;
  });
  return `<ol class="bill-track${big ? " is-big" : ""}">${li.join("")}</ol>`;
}

// The bill's name in the list: ours when we've written about it, else the Legislature's summary
function formatSummary(t, id, b) {
  return t.texts[id]?.name || b.catch_line;
}
function renderTags({ ctx, session }, b) {
  const ids = getMechanisms(ctx.billNotes, session, b);
  const names = ids.map((id) => ctx.mechanisms.find((m) => m.id === id)?.name || id);
  if (!names.length && b.funding)
    names.push(b.catch_line.includes("State School Fund") ? "State School Fund" : "School funding");
  return names.map((n) => `<span class="pos-tag">${escapeHtml(n)}</span>`).join("");
}
// The number the bill had as a draft, for the searches to read
export function renderDraftNumber(b) {
  return b.lc ? ` data-lc="${b.lc}"` : "";
}
// Under the summary on a session's list; pages that mix sessions leave it out
function renderSponsorLine({ ctx, session }, b) {
  const line = buildSponsorLine(b.sponsors, session, ctx.people);
  if (!line) return "";
  const hidden = line.hidden && ` data-sponsors="${escapeHtml(line.hidden)}"`;
  const others = line.others && ` <span>${line.others}</span>`;
  return `<p class="bill-facts"${hidden}><span>${escapeHtml(line.text)}</span>${others}</p>`;
}
// t: { ctx, session, stages, texts, groups, over }, what every part of a session's pages reads. On a page that mixes sessions,
// mixed holds what else the row says: { facts }, and its number gets the year
function renderRow(t, b, mixed) {
  const { session, stages } = t;
  const tags = [
    b.funding && "funding",
    b.recent && "recent",
    b.bill[0] === "H" ? "house" : "senate",
    ...(mixed ? [] : getPickTags(t, b)),
  ].filter(Boolean);
  const facts = [
    ...(mixed?.facts || []).map((f) => `<span>${escapeHtml(f)}</span>`),
    b.next_meeting &&
      `<span class="bill-next">${renderIcon("calendar")}${escapeHtml(formatMeeting(b.next_meeting))}</span>`,
    `<span>${escapeHtml(formatWhere(b, session, stages))}</span>`,
    b.last_action &&
      `<span>Last action ${formatApDate(b.last_action.date)}${mixed ? `: ${escapeHtml(b.last_action.text)}` : ""}</span>`,
  ];
  const year = mixed ? ` (${getSessionSlug(session)})` : "";
  return (
    `<li class="bill-row" data-tags="${tags.join(" ")}"><div class="bill-main"><p class="bill-head"><a class="list-link" href="${getBillUrl(session, b.bill)}"${renderDraftNumber(b)}>${formatBillNumber(b.bill)}${year}</a>${renderTags(t, b)}</p>` +
    `<p class="bill-sum">${escapeHtml(formatSummary(t, `${session}-${b.bill}`, b))}</p>${mixed ? "" : renderSponsorLine(t, b)}<p class="bill-facts">${facts.filter(Boolean).join(" ")}</p></div>${renderTrack(t, b)}</li>`
  );
}

// The tracked bills a topic or person page lists: rows are { session, b, facts }
export function renderBillRows(ctx, rows) {
  const li = rows.map(({ session, b, facts }) =>
    renderRow({ ctx, session, stages: ctx.stages, texts: ctx.texts }, b, { facts }),
  );
  return `<ul class="bill-list">${li.join("")}</ul>`;
}

function renderGroup(t, p, { id, heading, note, icon, quiet, bills }) {
  const text = note && p.render(note, "bill_notes.csv").replace("<p>", '<p class="box-note">');
  const more =
    bills.length > SHOWN
      ? `<p class="bill-more" hidden><button type="button" class="btn-2" aria-expanded="false" aria-controls="${id}-list">${formatShowAll(bills.length, false)}</button></p>`
      : "";
  return (
    `<section class="box bill-group${quiet ? " is-quiet" : ""}" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${renderIcon(icon, "i h-icon")}${heading} <span class="bill-count">${bills.length}</span></h2>${text}` +
    `<ul class="bill-list" id="${id}-list">${bills.map((b) => renderRow(t, b)).join("")}</ul>${more}</section>`
  );
}

// The side card that counts the bills at each step of the path and links to each step's group. bills.js moves it above
// the list on phones, closed
function renderPath(p, groups, over) {
  const count = (id) => groups.find((g) => g.id === id)?.bills.length || 0;
  const step = (id, { name, icon }, isOff) => {
    const n = count(id);
    const inner = `<span class="bill-dot">${renderIcon(icon)}</span><span class="bill-step-name">${name}</span> <span class="bill-n">${n}</span>`;
    const mark = isOff ? "is-quiet" : "is-none";
    return `<li class="${n && !isOff ? "" : mark}">${n ? `<a href="#${id}">${inner}</a>` : `<div>${inner}</div>`}</li>`;
  };
  const parts = PATH.map(({ id, name, steps, off }) => {
    const items = (set) => Object.entries(set).map(([key, s]) => [`${id}-${key}`, s]);
    const left = items(off).filter(([k]) => count(k));
    const total = [...items(steps), ...left].reduce((n, [k]) => n + count(k), 0);
    const list = (set, isOff) => set.map(([k, s]) => step(k, s, isOff)).join("");
    return `<section aria-labelledby="path-${id}"><h3 id="path-${id}">${name} <span class="bill-total">${formatBills(total)}</span></h3><ol>${list(items(steps), false)}</ol>${left.length ? `<ul>${list(left, true)}</ul>` : ""}</section>`;
  });
  return (
    `<nav class="box side-box side-top bill-path" aria-labelledby="path-h"><details open><summary><h2 class="side-title" id="path-h">Bills by step</h2></summary>` +
    `<p class="bill-path-note">${over ? "How far bills got, and how many became law" : "How many bills are waiting at each step"}</p>${parts.join("")}${p.linkMentions(`<p class="bill-path-note"><a href="/visuals/how-a-bill-moves/">How a bill becomes law</a></p>`)}</details></nav>`
  );
}

// The number of bills and what became of them, each beside its step's icon
function renderStats({ groups, stages }) {
  const total = groups.reduce((n, g) => n + g.bills.length, 0);
  const stats = [{ n: total, icon: "bill", label: total === 1 ? "bill" : "bills" }, ...computeTally(groups, stages)];
  const li = stats.map(
    ({ n, icon, label }) =>
      `<li${icon === "stop" ? ' class="is-stop"' : ""}><span class="bill-dot">${renderIcon(icon)}</span><span><strong>${n}</strong> ${label}</span></li>`,
  );
  return `<ul class="bill-stats">${li.join("")}</ul>`;
}

// example: a number from the page's own bills, so trying it finds one
function renderSearchBox(example, noun = "bill") {
  return `<p class="list-filter"><label for="${noun}-q">Find a ${noun}</label><span class="bill-q-box">${renderIcon("search")}<input id="${noun}-q" type="search" autocomplete="off" placeholder="Number or words, such as ${example}" aria-describedby="${noun}-hint"></span><span id="${noun}-hint" class="vh">A number or words, such as ${example} or special education</span></p>`;
}

const SEARCH_OVER = 10; // a list of more bills or votes than this gets a search
// Left out of the site search, whose results would quote its example words
export function renderBillSearch(rows, noun = "bill", selector = ".bill-row") {
  return rows.length > SEARCH_OVER
    ? `<div class="bill-filter" data-rows="${selector}" hidden data-pagefind-ignore>${renderSearchBox(rows[0].b.bill.replace(/\D/g, ""), noun)}<p class="list-filter-n" id="${noun}-n" aria-live="polite"></p></div><script type="module" src="/assets/bill-search.js"></script>`
    : "";
}

// A committee's or legislator's tag on their bills' rows, their value in the list's menu and their part of its address
function formatCommitteeTag(c) {
  return `committee=${c.url.split("/").at(-2)}`;
}
function formatSponsorTag(person) {
  return `sponsor=${person.id}`;
}
// The committees a bill was sent to and the legislators who sponsored it, as tags
function getPickTags({ ctx, session }, b) {
  return [
    ...ctx.committees.filter((c) => isSentTo(b, c.code)).map(formatCommitteeTag),
    ...findSponsors(b, session, ctx.people).map(formatSponsorTag),
  ];
}

// The menu that picks one committee or one legislator, each with how many of the list's bills it finds
function renderPickMenu(t, bills) {
  const tags = bills.flatMap((b) => getPickTags(t, b));
  const renderOptions = (label, picks) => {
    const options = picks
      .map(([tag, name]) => [tag, name, tags.filter((x) => x === tag).length])
      .filter(([, , n]) => n)
      .map(([tag, name, n]) => `<option value="${tag}">${escapeHtml(name)} (${n})</option>`);
    return options.length ? `<optgroup label="${label}">${options.join("")}</optgroup>` : "";
  };
  const committees = t.ctx.committees.map((c) => [formatCommitteeTag(c), c.short.replace(/ Committee$/, "")]);
  const sponsors = t.ctx.people
    .map((person) => [formatSponsorTag(person), formatLastFirst(person)])
    .sort(([, a], [, b]) => a.localeCompare(b));
  const groups = renderOptions("Sent to committee", committees) + renderOptions("Sponsored by", sponsors);
  return groups
    ? `<p class="list-filter" data-pagefind-ignore><label for="bill-by">Committee or sponsor</label><select id="bill-by"><option value="">Any</option>${groups}</select></p>`
    : "";
}

// The filters that match at least one bill: none changed in the past week once a session is over
function renderFilters(t, bills) {
  const FILTERS = [
    ["funding", "School funding", (b) => b.funding],
    ["recent", "Changed this week", (b) => b.recent],
    ["house", "House bills", (b) => b.bill[0] === "H"],
    ["senate", "Senate bills", (b) => b.bill[0] === "S"],
  ];
  const buttons = FILTERS.map(([key, label, has]) => [key, label, bills.filter(has).length])
    .filter(([, , n]) => n)
    .map(
      ([key, label, n]) =>
        `<li><button type="button" data-filter="${key}" aria-pressed="false">${label} (${n})</button></li>`,
    );
  return (
    `<div class="bill-filter" hidden><div class="bill-find">${renderSearchBox("2953")}${renderPickMenu(t, bills)}</div>` +
    `<div class="filters quote-filter" role="group" aria-label="Filter bills"><ul>${buttons.join("")}</ul></div><p class="list-filter-n" id="bill-n" aria-live="polite"></p><p class="bill-none" hidden>No bills match. <button type="button" class="btn-2">Clear the search and filters</button></p></div>`
  );
}

const LIST_CRUMBS = [
  ["Home", "/"],
  ["Tools", "/tools/"],
  ["Bills", LIST],
];
function buildListPage(t) {
  const { ctx, session, groups, file } = t;
  const name = formatSession(session);
  const id = `tool:bills-${getSessionSlug(session)}`;
  const p = new Page(ctx, id, getListUrl(session), `Education bills in the ${name}`);
  const bills = groups.flatMap((g) => g.bills);
  const updated = `Updated ${formatApDate(file.refreshed)}`;
  p.body =
    renderStats(t) +
    (t.over && bills.some(isDead)
      ? `<p class="bill-asof">Died means the session ended, or a vote failed, before the bill became law.</p>`
      : "") +
    // how fresh the list is matters at the top only while a bill can still move
    (bills.every(isFinished) ? "" : `<p class="bill-asof">${updated}</p>`) +
    renderFilters(t, bills) +
    groups.map((g) => renderGroup(t, p, g)).join("") +
    `<p class="bill-asof">${updated}, from the Legislature's records. <a href="${LIST}#how-h">How bills get on this list</a></p>`;
  Object.assign(p, {
    sourceFile: [`analysis/data/bills/${session}.json`, "tools/olis_bill_list.csv"],
    seo: `Oregon education bills, ${name}`,
    description: `Every education bill in the Oregon Legislature's ${name}, grouped by step: where each one is, its last action and how far it got.`,
    crumbs: LIST_CRUMBS,
    module: "bills",
    sideTop: renderPath(p, groups, t.over),
  });
  return p;
}

// ------------------------------------------------------------- the sessions

// newest first ("2027S1", a special session, sorts after "2027R1")
function sortSessions(sessions) {
  return [...sessions].sort((a, b) => b.session.localeCompare(a.session));
}

function renderSessionCard(t) {
  const { session, groups, file } = t;
  const bills = groups.flatMap((g) => g.bills);
  const length = getSessionLength(session);
  const url = getListUrl(session);
  const id = `s-${getSessionSlug(session)}`;
  const funding = bills.filter((b) => b.funding).length;
  const notes = [
    length && `${length.name === "long" ? "Long" : "Short"} session, up to ${length.days} days`,
    !bills.every(isFinished) && `Updated ${formatApDate(file.refreshed)}`,
  ].filter(Boolean);
  return (
    `<section class="box bill-session" aria-labelledby="${id}"><h2 id="${id}"><a href="${url}">${formatSession(session)}</a></h2>` +
    (notes.length ? `<p class="box-note">${notes.join(" · ")}</p>` : "") +
    renderStats(t) +
    (funding ? `<p><a href="${url}?show=funding">See the school funding bills (${funding})</a></p>` : "") +
    `</section>`
  );
}

// ------------------------------------------------------------- a session with no bills yet

// budget_calendar.csv's rows by id, without the year, in words for a reader new to the Legislature
const KEY_DATES = {
  "first-reading": "First reading of bills filed before the session",
  "intro-deadline": "Deadline to introduce bills, except a few per legislator",
  "first-chamber-deadline": "Deadline for most committees to vote on bills in their first chamber",
  "second-chamber-deadline": "Deadline for most committees to vote on bills in their second chamber",
  "target-end": "Target date to finish",
};
// The daily refresh writes a session's file once a bill is on its list, and the list then takes over this page's address
function buildUpcoming(ctx) {
  const find = (id) => ctx.dataRows[`data/budget_calendar/${id}`];
  const tracked = new Set(Object.values(ctx.billFiles).map((f) => f.session));
  return Object.keys(ctx.dataRows)
    .flatMap((ref) => ref.match(/^data\/budget_calendar\/session-(\d{4})$/)?.[1] || [])
    .filter((year) => !tracked.has(`${year}R1`))
    .map((year) => {
      const { start, end, source } = find(`session-${year}`);
      const dates = [
        { event: "Session starts", start, source },
        ...Object.entries(KEY_DATES).flatMap(([id, event]) => {
          const row = find(`${id}-${year}`);
          return row ? { ...row, event } : [];
        }),
        { event: "Last day, unless two-thirds of each chamber votes for more time", start: end, source },
      ].sort((a, b) => a.start.localeCompare(b.start));
      const drafts = Object.entries(ctx.dataRows)
        .filter(([ref, row]) => ref.startsWith("data/bill_drafts/") && row.session === `${year}R1`)
        .map(([, row]) => row);
      return { ctx, session: `${year}R1`, year, dates, drafts, starts: formatStart(start, ctx.today) };
    });
}
function formatStart(start, today) {
  return `${start > today ? "starts" : "started"} ${formatApDate(start)}`;
}

function renderUpcomingCard({ session, starts }) {
  const id = `s-${getSessionSlug(session)}`;
  return (
    `<section class="box bill-session" aria-labelledby="${id}"><h2 id="${id}"><a href="${getListUrl(session)}">${formatSession(session)}</a></h2>` +
    `<p>No bills listed yet. The session ${starts}.</p></section>`
  );
}

function buildUpcomingPage({ ctx, session, year, dates, drafts, starts }, sessions) {
  const name = formatSession(session);
  const p = new Page(ctx, `tool:bills-${year}`, getListUrl(session), `Education bills in the ${name}`);
  const past = sortSessions(sessions).map((t) => {
    const total = t.groups.reduce((n, g) => n + g.bills.length, 0);
    const [law] = computeTally(t.groups, t.stages);
    return `- [${formatSession(t.session)}](${getListUrl(t.session)}): ${formatBills(total)}, ${law.n} ${law.label}`;
  });
  const box = (id, title, text, file = "data/budget_calendar.csv") =>
    `<section class="box" aria-labelledby="${id}"><h2 id="${id}">${title}</h2>${p.render(text, file)}</section>`;
  const posted = `The education committees have posted these drafts of bills, called legislative concepts (LCs). A draft gets a bill number when it's filed, and it can change before then.

${drafts.map((d) => `- **${d.draft}:** ${d.summary} ${d.source}`).join("\n")}

We leave out drafts that only order a general study of education, and drafts about colleges. This isn't a full list of what's coming: many bills are never posted as drafts.`;
  const what = `A bill joins this list once it's sent to an education committee ([how bills get on the list](${LIST}#how-h)). In the long sessions of 2023 and 2025, the first ones got there in the week before the session started. The list is then updated daily.

For each bill you'll see:

- where it is on [the way to becoming law](/visuals/how-a-bill-moves/), and its next hearing
- what it would do, in the Legislature's summary
- who sponsored it, and how committee members voted`;
  const when = dates
    .map(
      (d) => `- **${formatApDate(d.start)}:** ${d.event}${d.status === "tentative" ? " (not final)" : ""} ${d.source}`,
    )
    .join("\n");
  const tentative = dates.some((d) => d.status === "tentative")
    ? "\n\nThe dates marked “not final” can change until the Legislature adopts its calendar."
    : "";
  p.body =
    `<p>No ${year} bills are listed yet. The session ${starts}.</p>` +
    (drafts.length ? box("drafts-h", "Drafts posted so far", posted, "data/bill_drafts.csv") : "") +
    box("what-h", "What will be here", what) +
    box("dates-h", "Key dates", when + tentative) +
    box("past-h", "Earlier sessions", past.join("\n"));
  Object.assign(p, {
    sourceFile: ["analysis/data/budget_calendar.csv", drafts.length && "analysis/data/bill_drafts.csv"].filter(Boolean),
    seo: `Oregon education bills, ${name}`,
    description: `Where the education bills in the Oregon Legislature's ${name} will be listed: what the list will show, the session's key dates and the bills from earlier sessions.`,
    crumbs: LIST_CRUMBS,
  });
  return p;
}

// /bills/: every session, newest first
function buildSessionsPage(ctx, sessions, upcoming) {
  const p = new Page(ctx, "tool:bills", LIST, "Oregon education bill tracker");
  const how = p.render(
    `Each list has every House bill (HB) and Senate bill (SB) sent to the House or Senate education committee or to the Ways and Means Education Subcommittee. We add bills sent to other committees if they are about K-12 schools, change school money or put a specific duty on schools. We leave out rules for employers or public bodies in general, taxes that aren't set aside for schools, and bills only about colleges, universities or other agencies.

A bill counts as school funding if its summary names the State School Fund, or if we've marked it as changing school funding or how schools are judged. The “Committee or sponsor” menu picks the bills sent to one of the [committees we follow](/committees/), or those one legislator sponsored, as a chief sponsor or not. Choose Ways and Means for every bill sent to the Legislature's budget committee. A committee's bills include those that have since left it, but not those that were due to go there and never did. To find a bill by the number it had as a draft, search for LC and the number, such as LC 779. Each bill's place comes from our reading of its history in the Legislature's records.

A short session has fewer bills. In even-numbered years the Legislature can meet for up to 35 days and in odd-numbered years for up to 160, unless two-thirds of each chamber votes for more time [SRC:legislature/constitution/oregon-constitution.html].

Want an email when a bill moves? The Legislature has [free bill alerts](${ALERTS}).`,
    "bill_notes.csv",
  );
  p.body =
    upcoming.map(renderUpcomingCard).join("") +
    sortSessions(sessions).map(renderSessionCard).join("") +
    `<section class="box" aria-labelledby="how-h"><h2 id="how-h">How bills get on these lists</h2>${how}</section>`;
  Object.assign(p, {
    sourceFile: ["analysis/data/bills", "tools/olis_bill_list.csv"],
    description:
      "Every education bill in the Oregon Legislature, by session: how many became law, how many died, and where each one is.",
    crumbs: [
      ["Home", "/"],
      ["Tools", "/tools/"],
    ],
  });
  return p;
}

// ------------------------------------------------------------- a bill's page

// A member of the Legislature, linked when they have a page here
function renderMember(p, session, name) {
  const person = findMember(name, session, p.ctx.people);
  if (!person) return renderCommitteeNames(p, formatMember(name));
  const id = `person:${person.id}`;
  const e = p.ctx.entities[id];
  p.card(id, e);
  // their title is the one they had in that session, as they may have changed chambers since
  return `<a href="${e.url}" data-card="${id}">${name.slice(0, 3)}. ${escapeHtml(person.name)}</a>`;
}
function renderSponsor(p, session, name) {
  const party = findParty(name, session, p.ctx.people);
  return renderMember(p, session, name) + (party ? `&nbsp;(${party})` : "");
}
function renderMembers(p, session, names) {
  return names.map((n) => renderMember(p, session, n)).join(", ");
}
// Text with each committee we have a page for linked, by the name the Legislature gives it
function renderCommitteeNames(p, text) {
  let html = escapeHtml(text);
  for (const { code, name, url } of p.ctx.committees) {
    if (!html.includes(name)) continue;
    const id = `committee:${code}`;
    p.card(id, p.ctx.entities[id]);
    html = html.replace(name, `<a href="${url}" data-card="${id}">${name}</a>`);
  }
  return html;
}

function renderSponsors(p, session, { chief, regular }) {
  if (!chief.length && !regular.length)
    return "<p>The Legislature's records name no legislator or committee as sponsor. A bill can be filed at the request of an agency or someone else.</p>";
  // a sponsor's page lists the bill among its related pages; a committee member's vote alone doesn't make it one
  for (const person of [...chief, ...regular].map((name) => findMember(name, session, p.ctx.people)))
    if (person) p.refs.add(`person:${person.id}`);
  const render = (names) => names.map((name) => renderSponsor(p, session, name)).join(", ");
  const li = [
    chief.length && `<li><strong>Chief sponsors:</strong> ${render(chief)}</li>`,
    regular.length &&
      `<li><strong>${chief.length ? `Also sponsored by (${regular.length})` : "Sponsors"}:</strong> ${render(regular)}</li>`,
  ];
  return `<ul>${li.filter(Boolean).join("")}</ul>`;
}

export function renderBadge(text, state) {
  return `<span class="badge is-${state}">${escapeHtml(text)}</span>`;
}
const VOTE = { Aye: "Yes", Nay: "No", "Excused for Business": "Excused" };
const VOTE_STATE = { Aye: "yes", Nay: "no" };
export function renderVoteBadge(kind) {
  return renderBadge(VOTE[kind] || kind, VOTE_STATE[kind] || "away");
}
function renderVotes(p, session, votes) {
  return votes
    .map((v) => {
      const kinds = ["Aye", "Nay", ...Object.keys(v.votes).filter((k) => !VOTE_STATE[k])].filter((k) => v.votes[k]);
      const li = kinds.map(
        (k) =>
          `<li class="vote">${renderVoteBadge(k)} <strong>(${v.votes[k].length}):</strong> ${renderMembers(p, session, v.votes[k])}</li>`,
      );
      const counts = kinds.map((k) => `${renderVoteBadge(k)} ${v.votes[k].length}`).join(", ");
      const committee = escapeHtml(v.committee);
      return (
        `<h3>${renderCommitteeNames(p, v.committee)}, ${formatApDate(v.date)}</h3><p class="vote">${counts}</p>` +
        `<details class="read-more"><summary>See how each member voted<span class="vh"> in the ${committee}</span></summary><ul>${li.join("")}</ul></details>`
      );
    })
    .join("");
}

// The Legislature's list writes a submitter as "Senator Janeen Sollman"; one we can't match to a member has no link
function renderExplanations(p, session, rows) {
  const li = rows.map(({ submitter, date, url }) => {
    const [, title, name] = submitter.match(/^(Rep|Sen)\w* (.+)$/) || [];
    const short = title ? `${title}. ${name}` : submitter;
    const person = p.ctx.people.find((x) => x.name === name);
    // a member can change chambers during a session, and then has a seat in each
    const seat = person?.seats.find((s) => s.session === session && s.label.startsWith(title));
    const by = `<span class="vh"> by ${escapeHtml(short)}</span>`;
    return `<li>${seat ? renderMember(p, session, seat.label) : escapeHtml(short)}: <a href="${escapeHtml(url)}">Explanation filed ${formatApDate(date)}${by}</a></li>`;
  });
  return li.length
    ? `<p class="box-note">Why they voted as they did, in their own words, as filed with the Legislature</p><ul>${li.join("")}</ul>`
    : "";
}

function renderActions(t, b) {
  const li = (a) => {
    const icon = findActionIcon(a.text, t.stages);
    const kind = icon ? (icon === "stop" ? ' class="is-stop"' : "") : ' class="is-none"';
    return `<li${kind}><span class="bill-dot">${icon ? renderIcon(icon) : ""}</span> <span class="bill-day">${formatApDate(a.date)}</span> <span class="bill-ch">${CHAMBER[a.chamber] || ""}</span> <span>${escapeHtml(a.text)}</span></li>`;
  };
  const list = (acts) => `<ol class="bill-acts">${acts.map(li).join("")}</ol>`;
  const main = filterMainActions(b.history, t.stages);
  const all =
    b.history.length > main.length
      ? `<details class="read-more"><summary>See all ${b.history.length} actions</summary>${list(b.history)}</details>`
      : "";
  return `<p class="box-note">The main steps, oldest first, in the Legislature's words</p>${list(main)}${all}`;
}

// Topics on the same mechanisms as the bill, as the Positions on record card matches them
function renderTopics(p, mechs) {
  const topics = Object.entries(p.ctx.entities).filter(
    ([id, e]) => id.startsWith("topic:") && e.mechanisms.some((m) => mechs.includes(m)),
  );
  if (!topics.length) return "";
  const li = topics.map(([id, e]) => {
    p.card(id, e);
    p.refs.add(id);
    return `<li><a class="list-link" href="${e.url}" data-card="${id}">${escapeHtml(e.title)}</a><p>${escapeHtml(e.lines[0])}</p></li>`;
  });
  return `<ul class="topic-list">${li.join("")}</ul>`;
}

function renderPositions(p, id) {
  const { positions, proposals, people } = p.ctx;
  const about = new Set([id, ...proposals.filter((r) => r.bill === id).map((r) => r.id)]);
  const li = positions
    .filter((r) => about.has(r.about))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((r) => {
      const who = people.some((x) => x.id === r.actor) ? `[[${r.actor}]]` : escapeHtml(r.actor);
      return `- ${who}, ${formatApAnyDate(r.date)}: ${escapeHtml(r.stance)} ${r.source}`;
    });
  return li.length ? p.render(li.join("\n"), "positions.csv") : "";
}

function renderRelated(p, t, id, related) {
  const bills = t.groups.flatMap((g) => g.bills);
  const rows = related.map((n) => {
    const b = bills.find((x) => x.bill === n);
    if (!b) throw new Error(`analysis/bills/${id}.md: related bill ${n} isn't on the ${t.session} list`);
    p.refs.add(`bill:${t.session}-${n}`);
    return renderRow(t, b);
  });
  return rows.length ? `<ul class="bill-list">${rows.join("")}</ul>` : "";
}

function renderDocuments(documents) {
  const seen = {};
  const li = sortDocuments(documents).map((d) => {
    const name = formatDocumentName(d.name);
    seen[name] = (seen[name] || 0) + 1;
    return `<li><a href="${escapeHtml(d.url)}">${escapeHtml(name)}${seen[name] > 1 ? `, ${seen[name]}` : ""}</a></li>`;
  });
  return li.length ? `<ul>${li.join("")}</ul>` : "";
}

function renderStatusBox(p, t, b) {
  const { ctx, session, stages, file } = t;
  const { icon } = STATUS[b.status];
  const where = renderCommitteeNames(p, formatWhere(b, session, stages));
  // the steps show the committee step as open while a second committee other than Ways and Means has the bill, so the first one's date goes here
  const first =
    b.steps.committee && computeSteps(b, stages)[0].state !== "done"
      ? `<dt>So far</dt><dd>On ${formatApDate(b.steps.committee)}, one committee sent the bill on${b.committee ? `. It then went to the ${renderCommitteeNames(p, b.committee)}` : ""}.</dd>`
      : "";
  const again = canVoteAgain(b, t.over, stages);
  const ended =
    b.status === "stopped" && !again ? `<dt>How it ended</dt><dd>${escapeHtml(formatStop(b, stages))}</dd>` : "";
  const coming = again
    ? `It can move only if the ${CHAMBER[b.chamber]} agrees to vote on it again.`
    : !isFinished(b) && formatNext(b, ctx.today);
  const next = coming ? `<dt>What's next</dt><dd>${escapeHtml(coming)}</dd>` : "";
  const last = b.last_action
    ? `<dt>Last action</dt><dd>${formatApDate(b.last_action.date)}: ${escapeHtml(b.last_action.text)}</dd>`
    : "";
  return (
    `<section class="box bill-status" aria-label="Status"><p class="bill-now"><span class="bill-pill is-${b.status}">${renderIcon(icon)}${formatPill(b, stages)}</span> <span>${where}</span></p>${renderTrack(t, b, true)}` +
    `<dl class="bill-dl">${first}${ended}${last}${next}</dl>` +
    `<p class="bill-asof">Updated ${formatApDate(file.refreshed)} · <a href="${getOlisUrl(session, b.bill)}">${formatBillNumber(b.bill)} on the Legislature's site</a></p></section>`
  );
}

const SUMMARY = "The Legislature's summary";
function buildBillPage(t, b) {
  const { ctx, session, texts } = t;
  const id = `${session}-${b.bill}`;
  const text = texts[id];
  const number = formatBillNumber(b.bill);
  const year = getSessionSlug(session);
  const p = new Page(
    ctx,
    `bill:${id}`,
    getBillUrl(session, b.bill),
    text ? `${number} (${year}): ${text.name}` : `${number} (${year})`,
  );
  const mechs = getMechanisms(ctx.billNotes, session, b);
  const again = canVoteAgain(b, t.over, t.stages);
  const stopped = b.status === "stopped" && !again;
  const summary = `${p.linkMentions(`<p>${escapeHtml(b.catch_line)}</p>`)}<p class="box-note bill-after">Written by the Legislature's staff, not the sponsors.${stopped ? " It describes what the bill would have done: it didn't become law." : ""}${b.lc ? ` Drafted as LC ${b.lc} before it got a bill number.` : ""}</p>`;
  // quotes tagged with the bill: its number alone can't say which session's bill a speaker means
  const quotes = ctx.quotes.filter((q) => q.bills?.includes(id));
  const explanations = ctx.voteExplanations.filter((r) => r.bill === id);
  const sections = [
    [text && SUMMARY, summary],
    [`What the bill ${stopped ? "would have done" : "does"}`, text ? p.render(text.detail, `bills/${id}.md`) : ""],
    ["Topics it touches", renderTopics(p, mechs)],
    ["Sponsors", renderSponsors(p, session, b.sponsors)],
    ["What they've said", renderQuotes(p, quotes)],
    ["Positions on record", renderPositions(p, id)],
    ["What has happened", renderActions(t, b)],
    ["Committee votes", renderVotes(p, session, b.committee_votes)],
    ["Vote explanations", renderExplanations(p, session, explanations)],
    ["Related bills", text ? renderRelated(p, t, id, text.related) : ""],
    ["Documents", renderDocuments(b.documents)],
  ];
  // a title that is only a number doesn't say what the bill does, so the Legislature's summary goes first
  const first = text
    ? ""
    : `<section class="box" aria-labelledby="summary-h"><h2 id="summary-h">${SUMMARY}</h2>${summary}</section>`;
  p.lead = first + renderStatusBox(p, t, b);
  p.summary = text?.short;
  p.summaryHtml = text && p.render(text.short, `bills/${id}.md`);
  p.body = sections
    .filter(([title, html]) => title && html)
    .map(([title, html]) => `<h2>${title}</h2>${html}`)
    .join("");
  const files = [
    `analysis/data/bills/${session}.json`,
    text && `analysis/bills/${id}.md`,
    explanations.length && "analysis/data/vote_explanations.json",
  ];
  Object.assign(p, {
    boxes: true,
    sourceFile: files.filter(Boolean),
    seo: `Oregon ${number} (${year}): ${text?.name || "status and votes"}`,
    line: truncate(text?.name || b.catch_line, 160),
    description: truncate(`Oregon ${number} (${year}) ${formatOutcome(b, again)}. Summary: ${b.catch_line}`, 155),
    crumbs: [
      ["Home", "/"],
      ["Tools", "/tools/"],
      ["Bills", LIST],
      [formatSession(session), getListUrl(session)],
    ],
  });
  return p;
}

export function buildBillPages(ctx, pages) {
  const { texts, stages } = ctx;
  const files = Object.values(ctx.billFiles);
  const known = new Set(files.flatMap((f) => f.bills.map((b) => `${f.session}-${b.bill}`)));
  const named = [
    ...Object.keys(texts).map((id) => [`analysis/bills/${id}.md`, id]),
    ...ctx.quotes.flatMap((q) => (q.bills || []).map((id) => ["analysis/people/quotes_all.jsonl", id])),
  ];
  for (const [file, id] of named)
    if (!known.has(id)) throw new Error(`${file}: ${id}: no such bill in analysis/data/bills/`);
  const sessions = files.map((file) => {
    const groups = buildBillList(file, ctx.billNotes, stages, ctx.today);
    return { ctx, file, session: file.session, stages, texts, groups, over: isOver(file.bills, stages) };
  });
  const upcoming = buildUpcoming(ctx);
  pages.push(buildSessionsPage(ctx, sessions, upcoming), ...upcoming.map((u) => buildUpcomingPage(u, sessions)));
  for (const t of sessions)
    pages.push(buildListPage(t), ...t.groups.flatMap((g) => g.bills.map((b) => buildBillPage(t, b))));
}
