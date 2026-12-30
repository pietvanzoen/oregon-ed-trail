// buildIndex (data.js) and buildRegistry (entities.js): the loaded archive indexed for lookups, and its entities, on tiny fixtures.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCommittees,
  buildIndex,
  buildPeople,
  findNewestDate,
  formatLastFirst,
  parseGitLog,
} from "../src/_includes/archive/data.js";
import { buildRegistry, sortTopics } from "../src/_includes/archive/entities.js";

const archive = {
  queue: [
    { path: "a/x.pdf ", title: "Queue title", date: "2026-01-01", url: "https://q/x" },
    { path: "b/y.pdf", title: "Y queue", date: "", url: "https://q/y" },
  ],
  manifest: [
    { path: "a/x.pdf", url: "https://m/x", final_url: "https://m/final", title: "Manifest title", date: "2020-01-01" },
    { path: "b/y.pdf", url: "https://m/y", final_url: "", title: "", date: "2026-02-02", stored_at: "https://rel/y" },
  ],
  news: [{ id: "n1", outlet: "O" }],
  derived: { "ssf.csv": [{ id: "r1", label: "L" }] },
  data: { "t.csv": [{ id: "1", v: "a" }, { v: "no id" }] },
  visuals: [{ id: "v", title: "V" }],
  glossary: [],
  topics: { "a.md": {} },
  guides: { "g.md": {} },
  peopleNotes: [],
  committeeNotes: [],
  legislature: { people: [], seats: [], committees: [], roles: [] },
};

describe("buildPeople", () => {
  const blank = { name: "", office: "", district: "", party: "", official_page: "" };
  const governor = { id: "gov", area: "Statewide", name: "Gov Smith", office: "Governor", official_page: "https://g" };
  const seat = (person, session, chamber, district) => ({ session, person, chamber, district, party: "D" });
  const people = buildPeople([{ id: "dee", area: "Salem", ...blank }, governor], {
    people: [
      { id: "abe", name: "Abe Lee" },
      { id: "dee", name: "Ann Dee" },
      { id: "eve", name: "Eve Fox" },
      { id: "gus", name: "Gus Hay" },
      { id: "ivy", name: "Ivy Jay" },
    ],
    seats: [
      seat("dee", "2025R1", "House", "17"), // changed chambers during the session
      seat("dee", "2025R1", "Senate", "9"),
      seat("ivy", "2025R1", "House", "5"),
      seat("eve", "2025R1", "Senate", "4"),
      seat("gus", "2026R1", "Senate", "4"),
      seat("dee", "2027R1", "Senate", "9"),
      seat("abe", "2027R1", "House", "3"),
      seat("eve", "2027R1", "Senate", "4"), // resigned, and Gus Hay took the seat
      seat("gus", "2027R1", "Senate", "4"),
    ],
    committees: [
      { code: "HED", chamber: "House" },
      { code: "SED", chamber: "Senate" },
      { code: "JWM", chamber: "Joint" },
    ],
    roles: [
      { session: "2025R1", committee: "HED", person: "dee", title: "Chair" },
      { session: "2025R1", committee: "JWM", person: "dee", title: "Member" },
      { session: "2025R1", committee: "SED", person: "dee", title: "Member" },
      { session: "2027R1", committee: "SED", person: "eve", title: "Member" },
    ],
  });
  it("lists the people with a note first, then every other legislator", () =>
    assert.deepEqual(
      people.map((p) => [p.id, p.noted]),
      [
        ["dee", true],
        ["gov", true],
        ["abe", false],
        ["eve", false],
        ["gus", false],
        ["ivy", false],
      ],
    ));
  it("counts as former whoever has no seat in the newest session, or was replaced in it", () =>
    assert.deepEqual(
      people.filter((p) => p.former).map((p) => p.id),
      ["eve", "ivy"], // not Gus Hay, who has no committee yet
    ));
  it("gives a legislator the Legislature's name and latest seat, and each seat its own chamber's committees", () => {
    const { seats, ...dee } = people[0];
    assert.deepEqual(dee, {
      id: "dee",
      area: "Salem",
      name: "Ann Dee",
      office: "Senate",
      district: "9",
      party: "D",
      official_page: "https://www.oregonlegislature.gov/dee",
      former: false,
      noted: true,
    });
    assert.deepEqual(
      seats.map((s) => [s.session, s.chamber, s.committees]),
      [
        ["2025R1", "House", [{ code: "HED", title: "Chair" }]],
        [
          "2025R1",
          "Senate",
          [
            { code: "JWM", title: "Member" },
            { code: "SED", title: "Member" },
          ],
        ],
        ["2027R1", "Senate", []],
      ],
    );
  });
  it("leaves other people's rows as written, with no seats", () =>
    assert.deepEqual(people[1], { ...governor, former: false, seats: [], noted: true }));
});

describe("buildCommittees", () => {
  const note = { committee: "HED", short_name: "House Education Committee", what_it_does: "Schools.", source: "S" };
  const row = { code: "HED", name: "House Committee on Education", chamber: "House", parent: null };
  const person = (id, label, ...seats) => ({
    id,
    name: id,
    seats: seats.map(([session, title]) => ({
      session,
      label,
      committees: title ? [{ code: "HED", title }] : [{ code: "XX", title: "Chair" }],
    })),
  });
  const people = [
    person("al", "Rep Zed", ["2023R1", "Chair"], ["2025R1", "Member"]),
    person("bo", "Rep Adams", ["2025R1", "Member"]),
    person("cy", "Rep Young", ["2025R1", "Vice-Chair"]),
    person("di", "Rep Dee", ["2025R1", ""]),
  ];
  const build = (n) => buildCommittees([{ ...note, ...n }], [row], people, ["2023R1", "2024R1", "2025R1"]);
  it("lists each session's members, newest session first, chairs before members and then by last name", () => {
    const [c] = build({});
    assert.equal(c.url, "/committees/house-education/");
    assert.deepEqual(
      c.sessions.map((s) => [s.session, ...s.members.map((m) => m.person.id)]),
      [
        ["2025R1", "cy", "bo", "al"],
        ["2023R1", "al"],
      ],
    );
  });
  it("throws on a committee the Legislature doesn't list, and on a note with a gap", () => {
    assert.throws(() => build({ committee: "NO" }), /no committee NO in committees\.json/);
    assert.throws(() => build({ source: "" }), /HED has no source/);
    assert.throws(() => buildCommittees([note], [row], [], ["2025R1"]), /HED has no members in any session/);
  });
});

describe("buildIndex", () => {
  const d = buildIndex(archive);
  it("takes the manifest's final_url over the queue URL, the queue's title and date over the manifest's", () =>
    assert.deepEqual(d.srcInfo["a/x.pdf"], {
      title: "Queue title",
      date: "2026-01-01",
      url: "https://m/final",
      copy: undefined,
    }));
  it("falls back to the manifest for what the queue leaves empty, and keeps a stored copy", () =>
    assert.deepEqual(d.srcInfo["b/y.pdf"], {
      title: "Y queue",
      date: "2026-02-02",
      url: "https://m/y",
      copy: "https://rel/y",
    }));
  it("keys derived rows <file>/<id>", () => assert.deepEqual(d.derived, { "ssf/r1": { id: "r1", label: "L" } }));
  it("keys data rows data/<file>/<id>, skipping a row with no id", () =>
    assert.deepEqual(Object.keys(d.dataRows), ["data/t/1"]));
  it("keys the other lists by id or path", () => {
    assert.deepEqual(Object.keys(d.news), ["n1"]);
    assert.deepEqual(Object.keys(d.visuals), ["v"]);
    assert.deepEqual(Object.keys(d.manifest), ["a/x.pdf", "b/y.pdf"]);
    assert.deepEqual([d.topicFiles, d.guideFiles], [["a.md"], ["g.md"]]);
  });
});

describe("buildRegistry", () => {
  const topic = (group, title) => ({ data: { group }, content: `# ${title}\n\nBody.\n` });
  const bill = (id) => ({
    bill: id,
    catch_line: "Studies schools.",
    status: "stopped",
    chamber: "H",
    committee: "House Committee on Education",
    last_action: { date: "2025-06-27", chamber: "H", text: "In committee upon adjournment." },
    history: [],
  });
  const base = {
    people: [{ id: "jo", name: "Jo Doe", office: "Senate", role_2027: "Chair", seats: [] }],
    committees: [],
    sessions: [],
    topics: {
      "a.md": topic("How much", "The Aardvark"),
      "b.md": topic("How much", "Middle"),
      "c.md": topic("How it's shared", "Alpha"), // first by title, but its group comes second
    },
    guides: { "g.md": { data: {}, content: "# Guide\n" } },
    glossaryAll: [
      { term: "ADM", kind: "acronym", full_name: "Average daily membership", tooltip: "t", definition: "d" },
    ],
    visuals: { v: { id: "v", kind: "bars", title: "V", description: "dv" } },
    topicFiles: ["a.md", "b.md", "c.md"],
    guideFiles: ["g.md"],
    billNotes: [],
    billStages: [{ stage: "ended", pattern: "upon adjournment" }],
    billTexts: { "2025R1-HB2.md": "# Our name\n\n## In short\n\nS.\n\n## What the bill does\n\nD.\n" },
    billFiles: {
      "2025R1.json": { session: "2025R1", bills: [bill("HB1"), bill("HB2")] },
      "2025S1.json": { session: "2025S1", bills: [bill("HB2")] },
      "2027R1.json": { session: "2027R1", bills: [bill("HB1")] },
    },
  };
  const r = buildRegistry(base);
  it("orders topics by group, then title without a leading The", () =>
    assert.deepEqual(r.topicOrder, ["topic:a", "topic:b", "topic:c"]));
  it("keeps entity keys in the order people, topics, guides, terms, visuals, bills", () =>
    assert.deepEqual(Object.keys(r.entities), [
      "person:jo",
      "topic:a",
      "topic:b",
      "topic:c",
      "guide:g",
      "term:ADM",
      "visual:v",
      "bill:2025R1-HB1",
      "bill:2025R1-HB2",
      "bill:2025S1-HB2",
      "bill:2027R1-HB1",
    ]));
  it("gives a bill a card with what it does, where it is and its last action", () => {
    const { title, url, lines } = r.entities["bill:2025R1-HB1"];
    assert.deepEqual(
      [title, url, lines],
      [
        "HB 1 (2025)",
        "/bills/2025/hb-1/",
        [
          "Studies schools.",
          "Died: House Committee on Education",
          "Last action June 27, 2025: In committee upon adjournment.",
        ],
      ],
    );
    assert.equal(r.entities["bill:2025R1-HB2"].lines[0], "Our name");
    const vetoed = {
      ...bill("HB1"),
      committee: null,
      history: [{ date: "2025-07-01", chamber: null, text: "Governor vetoed." }],
    };
    const billFiles = { "2025R1.json": { session: "2025R1", bills: [vetoed] } };
    const [, status] = buildRegistry({ ...base, billFiles }).entities["bill:2025R1-HB1"].lines;
    assert.equal(status, "Vetoed by the Governor");
  });
  it("finds a bill by number and year, and none when two sessions of a year share the number", () =>
    assert.deepEqual(r.billIds, {
      HB1: { 2025: "bill:2025R1-HB1", 2027: "bill:2027R1-HB1" },
      HB2: { 2025: undefined },
    }));
  it("maps analysis paths to entity ids", () =>
    assert.deepEqual(r.FILE_ENTITY, {
      "people/jo.md": "person:jo",
      "topics/a.md": "topic:a",
      "topics/b.md": "topic:b",
      "topics/c.md": "topic:c",
      "visuals/v.json": "visual:v",
      "guides/g.md": "guide:g",
    }));
  it("matches an acronym in its own case or as its full name in any case", () => {
    const res = r.termRes[0][1];
    const hits = (t) => res.some((re) => re.test(t));
    assert.deepEqual(
      [hits("the ADM rose"), hits("Average Daily Membership"), hits("the adm rose")],
      [true, true, false],
    );
  });
  it("lists overview pages by order then title, each followed by its parts by title", () => {
    const fm = (group, extra) => (title) => ({ data: { group, ...extra }, content: `# ${title}\n` });
    const topics = {
      "z.md": fm("How much", { order: 1 })("Zulu"),
      "p2.md": fm("How much", { parent: "z" })("Part B"),
      "p1.md": fm("How much", { parent: "z" })("Part A"),
      "a.md": fm("How much", {})("Alpha"), // no order: after the ordered ones
      "y.md": fm("How much", { order: 2 })("Yankee"),
    };
    const r2 = buildRegistry({ ...base, topics, topicFiles: Object.keys(topics) });
    assert.deepEqual(r2.topicOrder, ["topic:z", "topic:p1", "topic:p2", "topic:y", "topic:a"]);
    assert.equal(r2.entities["topic:p1"].parent, "topic:z");
  });
  it("throws on a part whose parent is missing, is itself a part or sits in another group", () => {
    const fm = (group, parent) => ({ data: { group, parent }, content: "# T\n" });
    const run = (topics) => () => buildRegistry({ ...base, topics, topicFiles: Object.keys(topics) });
    assert.throws(run({ "x.md": fm("How much", "nope") }), /topics\/x\.md: parent nope isn't a topic/);
    assert.throws(
      run({ "o.md": fm("How much"), "p.md": fm("How much", "o"), "x.md": fm("How much", "p") }),
      /topics\/x\.md: parent p is itself a part page/,
    );
    const ord = (order, parent) => ({ data: { group: "How much", order, parent }, content: "# T\n" });
    assert.throws(run({ "x.md": ord(0) }), /topics\/x\.md: order 0 isn't a whole number from 1/);
    assert.throws(run({ "x.md": ord("1.5") }), /order 1\.5 isn't a whole number from 1/);
    assert.throws(run({ "o.md": ord(1), "x.md": ord(2, "o") }), /topics\/x\.md: a part page has no `order`/);
    assert.throws(
      run({ "o.md": fm("How much"), "x.md": fm("What it buys", "o") }),
      /topics\/x\.md: group What it buys isn't its parent's \(How much\)/,
    );
  });
  it("throws on a topic whose group isn't one of the three questions", () =>
    assert.throws(
      () => buildRegistry({ ...base, topics: { "x.md": topic("Elsewhere", "X") }, topicFiles: ["x.md"] }),
      /topics\/x\.md: front matter needs `group:` set to one of: How much; How it's shared; What it buys/,
    ));
});

// two commits, newest first, as `git log --name-only --format=%x01%cs` prints them
const LOG = "\x012026-12-17\n\na.md\nb/c.md\n\n\x012026-12-10\n\na.md\nd/e.md\n";

describe("git log", () => {
  it("keeps each file's newest commit", () => {
    assert.deepEqual(
      [...parseGitLog(LOG)],
      [
        ["a.md", [1, "2026-12-17"]],
        ["b/c.md", [1, "2026-12-17"]],
        ["d/e.md", [2, "2026-12-10"]],
      ],
    );
  });
  it("is empty when git printed nothing", () => assert.equal(parseGitLog("").size, 0));
  it("dates a set of files and folders by the newest commit touching any of them", () => {
    const log = parseGitLog(LOG);
    assert.equal(findNewestDate(log, ["d"]), "2026-12-10");
    assert.equal(findNewestDate(log, ["d", "b"]), "2026-12-17");
    assert.equal(findNewestDate(log, ["d/e.md"]), "2026-12-10");
    // a folder matches by its path, not a prefix of a name
    assert.equal(findNewestDate(log, ["d/e"]), "");
    assert.equal(findNewestDate(log, []), "");
  });
});

// Two rows with one id would put whichever came last on a chart (#488)
describe("duplicate ids", () => {
  const dup = (over) => () => buildIndex({ ...archive, ...over });
  it("throws on two data rows with one id, naming the file", () =>
    assert.throws(
      dup({ data: { "t.csv": [{ id: "1" }, { id: "1" }] } }),
      /analysis\/data\/t\.csv: two rows with id 1/,
    ));
  it("throws on two derived rows with one id", () =>
    assert.throws(
      dup({ derived: { "ssf.csv": [{ id: "r1" }, { id: "r1" }] } }),
      /analysis\/derived\/ssf\.csv: two rows with id r1/,
    ));
  it("throws on two news records with one id", () =>
    assert.throws(dup({ news: [{ id: "n1" }, { id: "n1" }] }), /sources\/news\/index\.jsonl: two rows with id n1/));
  it("takes an id that names an Object method like any other", () =>
    assert.equal(
      buildIndex({ ...archive, data: { "t.csv": [{ id: "constructor" }] } }).dataRows["data/t/constructor"].id,
      "constructor",
    ));
  it("throws on two visuals with one id", () =>
    assert.throws(dup({ visuals: [{ id: "v" }, { id: "v" }] }), /analysis\/visuals: two files with id v/));
});

describe("sortTopics", () => {
  // "How much": B (order 1), A (no order), then C (order 2) with its part P; "How it's shared": D
  const e = (title, group, order = "", parent = "") => ({ title, group, order, parent });
  const entities = {
    "topic:a": e("A", "How much"),
    "topic:b": e("The B", "How much", 1),
    "topic:c": e("C", "How much", 2),
    "topic:p": e("P", "How much", "", "topic:c"),
    "topic:d": e("D", "How it's shared"),
  };
  it("lists by group, then order, then title, with each part after its parent", () => {
    assert.deepEqual(sortTopics(entities, ["a.md", "b.md", "c.md", "p.md", "d.md"]), [
      "topic:b",
      "topic:c",
      "topic:p",
      "topic:a",
      "topic:d",
    ]);
  });
});

it("writes a legislator's last name first, where the Legislature's label puts it", () => {
  const format = (name, label) => formatLastFirst({ name, seats: label ? [{ label }] : [] });
  assert.equal(format("Ricki Ruiz", "Rep Ruiz"), "Ruiz, Ricki");
  assert.equal(format("Julie Fahey", "Rep Speaker Fahey"), "Fahey, Julie");
  assert.equal(format("Sara Gelser Blouin", "Sen Gelser Blouin"), "Gelser Blouin, Sara");
  assert.equal(format("David Brock Smith", "Sen Smith DB"), "Smith, David Brock");
  assert.equal(format("James Manning Jr.", "Sen Manning Jr"), "Manning Jr., James");
  assert.equal(format("Lesly Muñoz", "Rep Munoz"), "Muñoz, Lesly");
  assert.equal(format("Courtney Neron Misslin", "Rep Neron"), "Neron Misslin, Courtney");
  assert.equal(format("Ann Dee", "Rep Fox"), "Ann Dee"); // a label that isn't in the name
});
