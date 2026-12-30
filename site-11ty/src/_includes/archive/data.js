// pattern: functional core
// The archive as the build reads it: load()'s files, indexed for lookups. Pure; build() calls it with load()'s result.
// Also the git log's parsing and newest-date choice, for "Last updated" (load.js runs git).

import { toSlug } from "./format.js";

// One id per row: two rows with one id would silently keep the last, which can put the wrong figure on a chart
function buildById(rows, file, what = "rows") {
  const out = {};
  for (const r of rows) {
    if (Object.hasOwn(out, r.id)) throw new Error(`${file}: two ${what} with id ${r.id}`);
    out[r.id] = r;
  }
  return out;
}

const NO_NOTE = { area: "", role_2025_26: "", role_2027: "", source: "" };
// Everyone with a page: people_notes.csv's rows in order, then every other legislator the API lists. A legislator takes
// the name, chamber, district, party and official page of their latest seat, the last of their rows in
// legislative_memberships.json; someone the API doesn't have keeps what their row says. seats: oldest first, each with
// its committees; noted: whether they have a row; former: a legislator out of office
export function buildPeople(notes, { people, seats, committees, roles }) {
  const seatsOf = Object.groupBy(seats, (s) => s.person);
  const rolesOf = Object.groupBy(roles, (r) => `${r.session} ${r.person}`);
  const chamberOf = Object.fromEntries(committees.map((c) => [c.code, c.chamber]));
  // someone who changed chambers in a session has two seats in it; a joint committee goes with the later one
  const getCommittees = (seat, next) =>
    (rolesOf[`${seat.session} ${seat.person}`] || [])
      .filter(({ committee }) => {
        const chamber = chamberOf[committee];
        return chamber === seat.chamber || (chamber === "Joint" && next?.session !== seat.session);
      })
      .map(({ committee, title }) => ({ code: committee, title }));
  const sessions = [...new Set(seats.map((s) => s.session))]; // the file is in session order
  const newest = sessions.at(-1);
  // a member who resigned stays on the session's list beside their successor (Bonham and Drazan, 2025): the one who has
  // held the seat longer left. shortcut: a seat new to both shows both as in office, use a hand-kept list if that happens
  const isOut = ({ person, session, chamber, district }) => {
    const holders = seats.filter((s) => s.chamber === chamber && s.district === district);
    const getFirst = (id) => holders.find((s) => s.person === id).session;
    const others = holders.filter((s) => s.session === session && s.person !== person);
    return (
      session !== newest ||
      others.some((s) => sessions.indexOf(getFirst(s.person)) > sessions.indexOf(getFirst(person)))
    );
  };
  const legislators = Object.fromEntries(
    people.map(({ id, name }) => {
      const mine = seatsOf[id];
      const { chamber, district, party } = mine.at(-1);
      return [
        id,
        {
          id,
          name,
          office: chamber,
          district,
          party,
          official_page: `https://www.oregonlegislature.gov/${id}`,
          former: isOut(mine.at(-1)),
          seats: mine.map(({ person, ...seat }, k) => ({ ...seat, committees: getCommittees(mine[k], mine[k + 1]) })),
        },
      ];
    }),
  );
  const noted = new Set(notes.map((n) => n.id));
  return [
    ...notes.map((n) => ({ ...n, former: false, seats: [], ...legislators[n.id], noted: true })),
    ...people.filter((p) => !noted.has(p.id)).map((p) => ({ ...NO_NOTE, ...legislators[p.id], noted: false })),
  ];
}

// A person's seats without the special sessions that list no committees, which add nothing to the session before
export function filterSeats({ seats }) {
  const kept = seats.filter((s) => s.committees.length || s.session[4] !== "S");
  return kept.length ? kept : seats;
}

const LEADS = ["Co-Chair", "Chair", "Co-Vice Chair", "Vice-Chair"];
export function isChair(title) {
  return /^(Co-)?Chair$/.test(title);
}
export function isLead(title) {
  return LEADS.includes(title);
}
// How high a title is on its committee, 0 the highest: chairs, vice chairs, then members
export function getRank(title) {
  return isLead(title) ? LEADS.indexOf(title) : LEADS.length;
}
// The last name the Legislature files someone under, from their latest label: "Rep Boshart Davis"
export function getLastName(person) {
  return person.seats.at(-1)?.label.replace(/^(Rep|Sen) (Speaker |President )?/, "") || person.name.split(" ").at(-1);
}
// "Gelser Blouin, Sara", for the bills list's menu, in order of last name. The Legislature's label says where the last name starts, but
// leaves out accents, a second last name ("Neron" for Neron Misslin) and the period in "Jr."
export function formatLastFirst(person) {
  const strip = (text) => Array.from(text, (c) => c.normalize("NFD")[0]).join("");
  const last = strip(getLastName(person)).replace(/ (Jr|[A-Z]{1,2})$/, "");
  const at = strip(person.name).lastIndexOf(` ${last}`);
  return at < 0 ? person.name : `${person.name.slice(at + 1)}, ${person.name.slice(0, at)}`;
}
export function sortByLastName(people) {
  return people.toSorted((a, b) => getLastName(a).localeCompare(getLastName(b)) || a.name.localeCompare(b.name));
}

// The committees with a row in committee_notes.csv, each with who sat on it in each session, newest first: { person, seat,
// title }, chairs before members
export function buildCommittees(notes, committees, people, sessions) {
  return notes.map((n) => {
    const row = committees.find((c) => c.code === n.committee);
    if (!row) throw new Error(`analysis/committee_notes.csv: no committee ${n.committee} in committees.json`);
    for (const k of ["short_name", "what_it_does", "source"])
      if (!n[k]) throw new Error(`analysis/committee_notes.csv: ${n.committee} has no ${k}`);
    const getMembers = (session) =>
      sortByLastName(people)
        .flatMap((person) => {
          const seat = person.seats.find((s) => s.session === session && s.committees.some((c) => c.code === row.code));
          return seat ? [{ person, seat, title: seat.committees.find((c) => c.code === row.code).title }] : [];
        })
        .sort((a, b) => getRank(a.title) - getRank(b.title));
    const listed = sessions
      .toReversed()
      .map((session) => ({ session, members: getMembers(session) }))
      .filter((s) => s.members.length);
    if (!listed.length) throw new Error(`analysis/committee_notes.csv: ${n.committee} has no members in any session`);
    const slug = toSlug(n.short_name.replace(/ Committee$/, "")); // the page's address
    return {
      ...row,
      short: n.short_name,
      what: n.what_it_does,
      source: n.source,
      url: `/committees/${slug}/`,
      sessions: listed,
    };
  });
}

export function buildIndex(archive) {
  const { queue, topics, guides, legislature } = archive;
  const people = buildPeople(archive.peopleNotes, legislature);
  const sessions = [...new Set(legislature.seats.map((s) => s.session))]; // the file is in session order
  const manifest = Object.fromEntries(archive.manifest.map((r) => [r.path, r]));
  const derived = {};
  for (const [f, rows] of Object.entries(archive.derived))
    for (const [id, r] of Object.entries(buildById(rows, `analysis/derived/${f}`)))
      derived[`${f.slice(0, -4)}/${id}`] = r;
  const srcInfo = {};
  for (const r of queue) srcInfo[r.path.trim()] = { title: r.title, date: r.date, url: r.url };
  for (const [p, r] of Object.entries(manifest))
    srcInfo[p] = {
      ...srcInfo[p],
      url: r.final_url || r.url,
      copy: r.stored_at, // a recording kept in a release, not in the repo
      title: srcInfo[p]?.title || r.title,
      date: srcInfo[p]?.date || r.date,
    };
  const tables = archive.data; // analysis/data: "<file>.csv" -> rows
  const dataRows = {}; // "data/<file>/<id>" -> row, for data files with an id column
  for (const [f, rows] of Object.entries(tables))
    for (const [id, r] of Object.entries(
      buildById(
        rows.filter((r) => r.id),
        `analysis/data/${f}`,
      ),
    ))
      dataRows[`data/${f.slice(0, -4)}/${id}`] = r;
  return {
    ...archive,
    people,
    committees: buildCommittees(archive.committeeNotes, legislature.committees, people, sessions),
    sessions, // oldest first; the interim after a two-year period's sessions
    glossaryAll: archive.glossary,
    tables,
    manifest,
    news: buildById(archive.news, "sources/news/index.jsonl"),
    derived,
    srcInfo,
    files: [], // files other than pages the build writes: { path, text } (the calculator's CSV from tools.js, /timeline.ics and /meetings.ics from lists.js)
    topicFiles: Object.keys(topics), // "<file>.md" -> { data, content }
    guideFiles: Object.keys(guides),
    dataRows,
    visuals: buildById(archive.visuals, "analysis/visuals", "files"), // analysis/visuals/<id>.json (adr/20261125-0411-visuals-as-derived-entities.md)
  };
}

// `git log --name-only --format=%x01%cs` output, newest first -> file -> [commit number, date] of its newest commit
// A sole proposer's same-day stance on their proposal is the same item (adr/20261220-1241-topic-positions-from-the-csvs.md)
export function findOwnStance(positions, r) {
  return positions.find((x) => x.about === r.id && x.actor === r.proposed_by && x.date === r.date);
}

export function parseGitLog(out) {
  const seen = new Map();
  out.split("\x01").forEach((commit, i) => {
    const [date, ...files] = commit.split("\n");
    for (const f of files) if (f && !seen.has(f)) seen.set(f, [i, date]);
  });
  return seen;
}

// Date of the newest commit touching any of these files or folders, "" when none did
export function findNewestDate(log, files) {
  let best = null;
  for (const f of files)
    for (const [p, hit] of log) if ((p === f || p.startsWith(`${f}/`)) && (!best || hit[0] < best[0])) best = hit;
  return best ? best[1] : "";
}
