// pattern: functional core
// The archive as the build reads it: load()'s files, indexed for lookups. Pure; build() calls it with load()'s result.
// Also the git log's parsing and newest-date choice, for "Last updated" (load.js runs git).

// One id per row: two rows with one id would silently keep the last, which can put the wrong figure on a chart
function buildById(rows, file, what = "rows") {
  const out = {};
  for (const r of rows) {
    if (Object.hasOwn(out, r.id)) throw new Error(`${file}: two ${what} with id ${r.id}`);
    out[r.id] = r;
  }
  return out;
}

// people_notes.csv's rows, each with the name, chamber, district, party and official page of a legislator's latest seat
// (the last of their rows in legislative_memberships.json); people the API doesn't have keep what their row says
export function buildPeople(notes, people, memberships) {
  return notes.map((note) => {
    const person = people.find((p) => p.id === note.id);
    if (!person) return note;
    const { chamber, district, party } = memberships.findLast((m) => m.person === note.id);
    const officialPage = `https://www.oregonlegislature.gov/${note.id}`;
    return { ...note, name: person.name, office: chamber, district, party, official_page: officialPage };
  });
}

export function buildIndex(archive) {
  const { queue, topics, guides } = archive;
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
