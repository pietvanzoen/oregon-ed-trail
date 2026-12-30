// The page builders (src/_includes/archive/pages/): the logic in them, on small fixtures. Not whole-page snapshots.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatKeyRoles, formatLeadRoles, getStatus } from "../src/_includes/archive/entities.js";
import { buildCommitteePages, filterEarlierMembers, formatMakeup } from "../src/_includes/archive/pages/committees.js";
import { buildGlossaryPages } from "../src/_includes/archive/pages/glossary.js";
import { buildHome } from "../src/_includes/archive/pages/home.js";
import { buildListPages, renderTimelineMarkdown } from "../src/_includes/archive/pages/lists.js";
import { buildPeoplePages, renderSeats } from "../src/_includes/archive/pages/people.js";
import { addCardsMarkdown, renderPositionsMarkdown } from "../src/_includes/archive/pages/topics.js";

const base = {
  srcInfo: {},
  news: {},
  derived: {},
  dataRows: { "data/x/1": { id: "1", value: "1", unit: "$M", source: "" } },
  // the numbers page shows two charts; one bar is the smallest thing visualHtml draws
  visuals: Object.fromEntries(
    ["funding-2027-29", "ssf-history"].map((id) => [
      id,
      { id, kind: "bars", title: id, column: "value", bars: [{ label: "A", ref: "data/x/1" }] },
    ]),
  ),
  FILE_ENTITY: {},
  termRes: [],
  entities: {},
  gitDate: () => "",
  today: "2026-12-12",
  start: "",
  timeline: "| Date | Type | Event | Source |\n|---|---|---|---|\n| 2026-12-10 | Key dates | Past | note |",
  updates: [],
  people: [],
  committees: [],
  sessions: [],
  tracked: [],
  billIds: {},
  profiles: {},
  positions: [],
  proposals: [],
  mechanisms: [],
  glossaryAll: [],
  about: { data: { title: "About" }, content: "About text." },
  feedback: { data: { title: "Feedback" }, content: "Feedback text." },
  manifest: {},
  quotes: [],
  tables: { "ssf_history.csv": [], "reserves.csv": [], "qem_gap.csv": [] },
  files: [],
};

describe("glossary", () => {
  const term = (t) => ({ term: t, kind: "term", definition: "A fund.", source: "", tooltip: "A fund." });
  const one = (g, ctx = {}) => {
    const pages = [];
    buildGlossaryPages(
      { ...base, ...ctx, glossaryAll: [{ source: "", tooltip: "", full_name: "", topics: "", ...g }] },
      pages,
    );
    return pages[0];
  };
  const qem = { term: "QEM", full_name: "Quality Education Model", kind: "acronym" };
  it("describes an acronym by its full name, the acronym and its tooltip", () =>
    assert.equal(
      one({ ...qem, tooltip: "Quality Education Model: the state's estimate", definition: "Long text." }).description,
      "Quality Education Model (QEM): the state's estimate.",
    ));
  it("falls back to the definition when the tooltip is only the name", () =>
    assert.equal(
      one({
        term: "DOR",
        full_name: "Oregon Department of Revenue",
        kind: "acronym",
        tooltip: "Oregon Department of Revenue",
        definition: "The state agency that assesses property. It publishes a history [SRC:x.pdf p.4].",
      }).description,
      "Oregon Department of Revenue (DOR): the state agency that assesses property. It publishes a history.",
    ));
  it("keeps whole sentences up to 160 characters, and doesn't split at Aug. or e.g.", () => {
    const s1 = "A plan for members hired after Aug. 29, 2003, e.g. Teachers.";
    const s2 = `X${"x".repeat(159 - s1.length)}.`; // s1, a space and s2 make 162, over the 154 left after "Plan: "
    assert.equal(
      one({ term: "plan", kind: "term", definition: `${s1} ${s2} Third one.` }).description,
      `Plan: a ${s1.slice(2)}`,
    );
    assert.equal(
      one({ term: "plan", kind: "term", definition: `${s1} Short. ${s2}` }).description,
      `Plan: a ${s1.slice(2)} Short.`,
    );
  });
  it("clips a first sentence over 160 characters", () => {
    const d = one({ term: "t", kind: "term", definition: `${"word ".repeat(40)}end.` }).description;
    assert.ok(d.length <= 160 && d.endsWith("…"), d);
  });
  const topicCtx = {
    entities: {
      "topic:a": { title: "Topic A", url: "/topics/a/", description: "What A finds." },
      "topic:b": { title: "Topic B", url: "/topics/b/", description: "B." },
      "guide:g": { title: "The guide", url: "/guides/g/" },
    },
  };
  it("adds a Read more box: the first topic with its description, the rest, and the first guide", () => {
    const b = one({ ...qem, definition: "D.", topics: "a; b" }, topicCtx).body;
    const box = b.slice(b.indexOf('class="box readmore"'));
    assert.ok(box.includes('href="/topics/a/"') && box.includes("What A finds."), box);
    assert.ok(box.split("Also explained in")[1].includes('href="/topics/b/"'), box);
    assert.ok(box.includes('href="/guides/g/"'), box);
  });
  it("picks the guide that walks through the main topic", () => {
    const ctx = { entities: { ...topicCtx.entities, "guide:h": { title: "H", url: "/guides/h/", topics: ["b"] } } };
    assert.ok(one({ ...qem, definition: "D.", topics: "b" }, ctx).body.includes('href="/guides/h/"'));
    assert.ok(one({ ...qem, definition: "D.", topics: "a" }, ctx).body.includes('href="/guides/g/"'));
  });
  it("caps a long tooltip, doesn't end at a semicolon, and lowercases a common first word", () => {
    const long = one({ ...qem, tooltip: `${"word ".repeat(40)}end`, definition: "D." }).description;
    assert.ok(long.length <= 160 && long.endsWith("…"), long);
    const semi = one({ term: "rate", kind: "term", definition: `Money for schools; ${"y ".repeat(90)}z. Second.` });
    assert.ok(
      semi.description.startsWith("Rate: money for schools; y y") && semi.description.endsWith("…"),
      semi.description,
    );
    assert.equal(
      one({ term: "fund", kind: "term", definition: "State School Fund money. More." }).description,
      "Fund: State School Fund money. More.",
    );
    assert.equal(
      one({ term: "ADM", full_name: "average daily membership", kind: "acronym", tooltip: "x", definition: "D." })
        .description,
      "Average daily membership (ADM): x.",
    );
  });
  it("shows only the guide when a term has no topics", () => {
    const b = one({ ...qem, definition: "D." }, topicCtx).body;
    assert.ok(b.includes('href="/guides/g/"') && !b.includes("/topics/") && !b.includes("Also explained in"), b);
  });
  it("throws on a topic that doesn't exist", () =>
    assert.throws(() => one({ ...qem, definition: "D.", topics: "nope" }, topicCtx), /QEM: topic nope/));
  it("throws when two terms make one page", () =>
    assert.throws(
      () => buildGlossaryPages({ ...base, glossaryAll: [term("State School Fund"), term("State school fund")] }, []),
      /two terms make the page \/glossary\/state-school-fund\//,
    ));
});

describe("people", () => {
  const jo = {
    id: "jo",
    name: "Jo Doe",
    office: "Senate",
    district: "5",
    party: "D",
    area: "Salem",
    role_2025_26: "Co-chair",
    role_2027: "",
    source: "",
    official_page: "",
    noted: true,
    seats: [
      {
        session: "2023R1",
        chamber: "House",
        district: "9",
        party: "D",
        label: "Rep Doe",
        committees: [{ code: "SED", title: "Member" }],
      },
      { session: "2024S1", chamber: "House", district: "9", party: "D", label: "Rep Doe", committees: [] },
      {
        session: "2025R1",
        chamber: "Senate",
        district: "5",
        party: "D",
        label: "Sen Doe",
        committees: [
          { code: "JWMNR", title: "Member" },
          { code: "SED", title: "Vice-Chair" },
        ],
      },
    ],
  };
  const al = {
    ...jo,
    former: true,
    id: "al",
    name: "Al <Roe>",
    role_2025_26: "",
    area: "",
    noted: false,
    seats: [{ session: "2023R1", chamber: "House", district: "3", party: "R", label: "Rep Roe", committees: [] }],
  };
  const kim = { ...jo, id: "kim", name: "Kim Bo", office: "Governor", district: "", party: "", seats: [] };
  const codes = [
    ["JWM", "Joint Committee on Ways and Means"],
    ["JWMED", "Subcommittee On Education"],
    ["HED", "House Committee on Education"],
    ["SED", "Senate Committee on Education"],
  ];
  const member = (person, title, i = person.seats.length - 1) => ({ person, seat: person.seats[i], title });
  const committees = codes.map(([code, name]) => ({
    code,
    name,
    short: `Short ${code}`,
    what: `What ${code} does.`,
    source: "note",
    url: `/committees/${code.toLowerCase()}/`,
    sessions: [
      { session: "2025R1", members: code === "SED" ? [member(jo, "Vice-Chair")] : [] },
      { session: "2023R1", members: code === "SED" ? [member(al, "Chair"), member(jo, "Member", 0)] : [] },
    ],
  }));
  const person = { kind: "Person", icon: "person", lines: [] };
  const ctx = {
    ...base,
    people: [jo, kim, al],
    committees,
    sessions: ["2023R1", "2025R1"],
    legislature: {
      committees: [
        ...codes.map(([code, name]) => ({ code, name, parent: null })),
        { code: "JWMNR", name: "Subcommittee On Natural Resources", parent: "JWM" },
      ],
    },
    entities: {
      ...Object.fromEntries(
        committees.map((c) => [`committee:${c.code}`, { title: c.short, url: c.url, lines: [], name: c.short }]),
      ),
      "person:kim": { ...person, title: "Gov. Kim Bo", url: "/people/kim/", name: "Kim Bo" },
      "person:al": { ...person, title: "Rep. Al <Roe>", url: "/people/al/", name: "Al <Roe>" },
      "person:jo": {
        kind: "Person",
        icon: "person",
        title: "Sen. Jo Doe",
        url: "/people/jo/",
        lines: [],
        name: "Jo Doe",
      },
    },
  };
  const pages = [];
  buildPeoplePages(ctx, pages);
  const p = pages.find((x) => x.id === "person:jo");
  it("marks a person with no profile a stub", () => {
    assert.ok(p.stub);
    assert.equal(p.sourceFile[0], "analysis/people/people_notes.csv");
  });
  it("describes them from people_notes.csv", () =>
    assert.equal(
      p.description,
      "Sen. Jo Doe (Democrat, Senate District 5, Salem): Co-chair. Their part in Oregon's school budget, cited.",
    ));
  it("shows the latest seat, our committees first and a subcommittee's parent, and folds earlier sessions away", () => {
    const [now, before] = p.body.split("<details");
    assert.match(now, /<h3>In the 2025 session: Democrat, Senate District 5<\/h3>/);
    assert.match(now, /<li><a [^>]*>Short SED<\/a>, <strong>vice chair<\/strong><\/li><li>Subcommittee On Natural Res/);
    assert.match(now, /Natural Resources \(Joint Committee on Ways and Means\)/);
    assert.match(before, /Earlier sessions since 2023 \(1\).*In the 2023 session: Democrat, House District 9/);
  });
  it("says when a former member was last listed, and gives someone with no seat no committees", () => {
    const card = pages.find((x) => x.id === "person:al").personCard;
    assert.match(card, /is-former">Former senator<.*Held Senate District 5.*Last listed in the 2023 session/);
    assert.ok(!pages.find((x) => x.id === "person:kim").body.includes("Seat and committees"));
  });

  const { body } = pages.find((x) => x.url === "/people/");
  const [who, all] = body.split('id="view-all"');
  it("opens the list on who decides: the offices, then each committee", () => {
    const heads = [...who.matchAll(/<h2 id="(\w+)-h">/g)].map((m) => m[1]);
    assert.deepEqual(heads, ["offices", "jwm", "jwmed", "hed", "sed"]);
    assert.match(
      who,
      /Democrat, Senate District 5<\/p><p class="person-role"><span class="year">2025<\/span> vice chair/,
    );
    assert.ok(!who.includes("/people/al/"));
  });
  it("gives a member with no title on the committee their other role, unless it says only that they're on it", () => {
    const list = (role) => {
      const ed = { ...jo, role_2025_26: role };
      const only = committees.map((c) => ({
        ...c,
        sessions: [{ session: "2025R1", members: c.code === "SED" ? [member(ed, "Member")] : [] }],
      }));
      const out = [];
      buildPeoplePages({ ...ctx, people: [ed], committees: only }, out);
      return out.find((x) => x.url === "/people/").body.split('id="view-all"')[0];
    };
    assert.match(list("Senate President"), /<span class="year">2025-26<\/span> Senate President/);
    assert.ok(!list("Short SED member").includes('class="person-role"'));
  });
  it("lists every legislator by chamber, the former ones last, with tags for the filters", () => {
    assert.deepEqual(
      [...all.matchAll(/<h2 id="(\w+)-h">/g)].map((m) => m[1]),
      ["senate", "former"],
    );
    assert.match(all, /data-tags="house rep"><p class="person-name">.*Al &#60;Roe&#62;/);
    assert.ok(!all.includes("/people/kim/"));
  });

  const committeePages = [];
  buildCommitteePages({ ...ctx, tracked: [] }, committeePages);
  const sed = committeePages.find((x) => x.url === "/committees/sed/");
  it("gives a committee its members now, and apart from them those who have left it", () => {
    const [now, before] = sed.body.split("<details");
    assert.match(now, /1 member: 1 Democrat\..*\/people\/jo\/.*Vice chair/);
    assert.match(before, /Earlier members since 2023 \(1\).*\/people\/al\/.*Chair\. Listed in the 2023 session/);
  });
  it("puts a committee's breadcrumbs one step below its list's", () => {
    const list = committeePages.find((x) => x.url === "/committees/");
    assert.deepEqual(sed.crumbs, [...list.crumbs, ["Committees", "/committees/"]]);
  });
  it("says so when none of our bills was sent to a committee", () =>
    assert.match(sed.body, /None of the bills in our .* was sent to this committee/));
  it("lists an earlier member once, with every session they sat in and the highest title they held", () => {
    const [ann, bo] = ["Ann", "Bo"].map((name) => ({ id: name, name, seats: [] }));
    const on = (session, ...members) => ({ session, members: members.map(([p, title]) => ({ person: p, title })) });
    const earlier = filterEarlierMembers([
      on("2027R1", [bo, "Member"]),
      on("2025R1", [ann, "Vice-Chair"], [bo, "Chair"]),
      on("2023R1", [ann, "Chair"]),
    ]);
    assert.deepEqual(earlier, [{ person: ann, title: "Chair", sessions: ["2023R1", "2025R1"] }]);
  });
  it("counts a committee's members by party, and by chamber when it has both", () => {
    const seat = (party, chamber) => ({ seat: { party, chamber } });
    const [a, b, c] = [seat("D", "House"), seat("R", "House"), seat("D", "Senate")];
    assert.equal(formatMakeup([a, b]), "2 members: 1 Democrat and 1 Republican");
    assert.equal(
      formatMakeup([a, b, c]),
      "3 members: 2 Democrats and 1 Republican; 2 from the House and 1 from the Senate",
    );
  });
  it("leads with the last committees listed when a session under way has none yet", () => {
    const early = { ...jo, seats: [...jo.seats, { ...jo.seats.at(-1), session: "2027R1", committees: [] }] };
    const page = { card() {} };
    const [shown, before] = renderSeats(ctx, page, early).split("<details");
    assert.match(shown, /2027 session.*No committees listed.*2025 session.*Short SED/);
    assert.ok(before.includes("2023 session") && !before.includes("2024 special"));
  });
  it("starts a former member's committees at the last session that lists any", () => {
    const left = {
      ...jo,
      former: true,
      seats: [...jo.seats, { ...jo.seats.at(-1), session: "2025I1", committees: [] }],
    };
    const [shown] = renderSeats(ctx, { card() {} }, left).split("<details");
    assert.ok(shown.includes("2025 session") && !shown.includes("interim"));
  });
  it("says what someone is now: in office, former or elected", () => {
    const status = (office, seats, former = false) => Object.values(getStatus({ office, seats, former }));
    assert.deepEqual(status("House", [{}]), ["Representative", "now"]);
    assert.deepEqual(status("Senate", [{}], true), ["Former senator", "former"]);
    assert.deepEqual(status("House (elected Nov. 3, 2026; unofficial results)", []), ["Representative-elect", "elect"]);
    assert.deepEqual(status("Governor", []), ["Governor", "now"]);
  });
  it("names the leadership roles someone has now, and none of 2025-26's once the 2027 session is listed", () => {
    const seat = { session: "2025R1", committees: [{ code: "JWM", title: "Co-Chair" }] };
    const roles = (role_2025_26, over, newest = "2025I1") =>
      formatLeadRoles({ role_2025_26, seats: [seat], former: false, ...over }, committees, newest);
    assert.deepEqual(roles("Speaker of the House; made the assignments"), [
      "Speaker of the House",
      "Co-chair, Short JWM",
    ]);
    assert.deepEqual(roles("House Republican Leader (Nov 2026)", {}, "2027R1"), ["Co-chair, Short JWM"]);
    assert.deepEqual(roles("Ways and Means member", { seats: jo.seats }), []); // a vice chair
    assert.deepEqual(roles("Senate President", { former: true }), []);
  });
  it("shows a special session with no committees only when there's nothing else", () => {
    const one = { ...jo, seats: [{ ...jo.seats.at(-1), session: "2027S1", committees: [] }] };
    assert.match(renderSeats(ctx, { card() {} }, one), /2027 special session 1.*No committees listed/);
    assert.deepEqual(formatKeyRoles({ seats: [...jo.seats, ...one.seats] }, committees), ["Short SED, vice chair"]);
    assert.deepEqual(formatKeyRoles({ seats: [...jo.seats, { ...one.seats[0], session: "2027R1" }] }, committees), []);
  });
  it("lists the committees with their chairs", () =>
    assert.match(committeePages[0].body, /Short SED<\/a>.*0 education bills since 2023/));

  it("says whose site the official page is on", () => {
    const render = (official_page) => {
      const out = [];
      buildPeoplePages({ ...ctx, people: [{ ...jo, official_page }] }, out);
      return out.find((p) => p.id === "person:jo").personCard;
    };
    assert.match(render("https://www.oregonlegislature.gov/jo"), />Official page on the Legislature&#39;s site<\/a>/);
    assert.match(render("https://www.oregon.gov/gov"), />Official page on oregon\.gov<\/a>/);
  });
});

describe("people's stances and proposals", () => {
  const person = (id) => ({
    id,
    name: id.toUpperCase(),
    office: "Senate",
    district: "",
    party: "",
    area: "",
    role_2025_26: "",
    role_2027: "",
    source: "",
    official_page: "",
    noted: true,
    seats: [],
  });
  const entity = (id) => ({ kind: "Person", icon: "person", title: id, url: `/people/${id}/`, lines: [], name: id });
  const ctx = {
    ...base,
    people: [person("jo"), person("al")],
    committees: ["JWM", "JWMED", "HED", "SED"].map((code) => ({
      code,
      short: code,
      url: "/",
      sessions: [{ session: "2025R1", members: [] }],
    })),
    sessions: ["2025R1"],
    entities: { "person:jo": entity("jo"), "person:al": entity("al") },
    mechanisms: [
      { id: "m1", name: "Fund One", page: "t1" },
      { id: "m2", name: "Fund Two", page: "t2" },
    ],
    positions: [
      { actor: "jo", date: "2026-05", stance: "Jo's stance", venue: "remarks", mechanisms: "m1;m2", source: "" },
      { actor: "Some Org", date: "2026-06", stance: "Org stance", venue: "letter", mechanisms: "m1", source: "" },
      // jo's same-day stance on her own p1 merges into it; a later one, and one on the joint p2, stay stances
      {
        actor: "jo",
        date: "2026-11",
        stance: "Backs it",
        venue: "remarks",
        mechanisms: "m2",
        source: "[NEWS:b]",
        about: "p1",
      },
      {
        actor: "jo",
        date: "2026-12",
        stance: "Still backs it",
        venue: "remarks",
        mechanisms: "m2",
        source: "",
        about: "p1",
      },
      {
        actor: "jo",
        date: "2026-12",
        stance: "Backs the joint",
        venue: "remarks",
        mechanisms: "m1",
        source: "",
        about: "p2",
      },
    ],
    proposals: [
      {
        id: "p1",
        proposed_by: "jo",
        date: "2026-11",
        proposal: "Jo's idea",
        mechanisms: "m2",
        amount: "$5M",
        source: "[NEWS:a] [NEWS:b]",
      },
      {
        id: "p2",
        proposed_by: "al; jo",
        date: "2026-12",
        proposal: "Joint idea",
        mechanisms: "m1",
        amount: "",
        source: "",
      },
      {
        id: "p3",
        proposed_by: "Some Org",
        date: "2026-07",
        proposal: "Org idea",
        mechanisms: "m1",
        amount: "",
        source: "",
      },
    ],
  };
  ctx.quotes = [
    { person: "jo", date: "2026-05", quote: "Jo's words", context: "", cite: "", mechanisms: [] },
    { person: "JWM", date: "2026-05", quote: "The committee's words", context: "", cite: "", mechanisms: [] },
  ];
  const pages = [];
  buildPeoplePages(ctx, pages);
  const body = (id) => pages.find((x) => x.id === `person:${id}`).body;
  it("lists a person's own stances with the topic pages of the mechanisms they bear on", () => {
    assert.ok(body("jo").includes("Jo&#39;s stance") || body("jo").includes("Jo's stance"));
    assert.ok(body("jo").includes('<a href="/topics/t1/">Fund One</a>, <a href="/topics/t2/">Fund Two</a>'));
    assert.ok(!body("jo").includes("Org stance") && !body("al").includes("Positions"));
  });
  it("shows a person's own quotes, under a heading only when there are some", () => {
    const [, said] = body("jo").split("<h2>In their words</h2>");
    assert.equal(said.match(/“/g).length, 1);
    assert.match(said, /“Jo(&#39;|')s words”/);
    assert.ok(!body("al").includes("In their words"));
  });
  it("lists the proposals whose proposed_by names the person, alone or among several", () => {
    assert.ok(body("jo").includes("$5M")); // p1, in its stance's words (below)
    assert.ok(body("jo").includes("Joint idea") && body("al").includes("Joint idea"));
    assert.ok(!body("jo").includes("Org idea") && !body("al").includes("Jo&#39;s idea"));
  });
  it("shows a sole proposer's same-day stance on their proposal once, as the proposal's row in the stance's words", () => {
    const [stances, props] = body("jo").split("Proposals");
    assert.ok(props.includes(">Backs it<") && !stances.includes(">Backs it<"));
    assert.ok(props.includes('aria-label="2 sources: a; b"')); // p1's [NEWS:a] [NEWS:b] and the stance's [NEWS:b], each once
    assert.ok(!props.includes("Jo's idea") && !props.includes("Jo&#39;s idea") && props.includes("$5M"));
    assert.ok(stances.includes("Still backs it") && stances.includes("Backs the joint"));
  });
});

describe("retired pages", () => {
  const pages = [];
  buildListPages(base, pages);
  for (const id of ["decisions", "questions", "promises"])
    it(`/${id}/ is a noindex stub that says where its content went`, () => {
      const p = pages.find((x) => x.id === id);
      assert.ok(p.noindex);
      assert.match(p.body, /This page has been retired\./);
      assert.match(p.body, /<a href="\//);
    });
  it("/tools/bills/ is a noindex stub that links to the tracker's new address", () => {
    const p = pages.find((x) => x.url === "/tools/bills/");
    assert.ok(p.noindex);
    assert.match(p.body, /<a href="\/bills\/"/);
  });
  it("/questions/ points to the open research issues on GitHub", () =>
    assert.ok(pages.find((x) => x.id === "questions").body.includes("label%3Aresearch")));
});

describe("timeline", () => {
  it("keeps the end month of a range across months", () => {
    const pages = [];
    buildListPages(
      {
        ...base,
        timeline:
          "| Date | Type | Event | Source |\n|---|---|---|---|\n| 2027-01-30 to 02-02 | Key dates | Session | note |",
      },
      pages,
    );
    assert.match(pages.find((x) => x.id === "timeline").body, /<h3>2027[^<]*<\/h3>[\s\S]*>Jan\. 30-Feb\. 2</);
  });
  it("groups both sections by year, what's happened newest first, and keeps each date on one line", () => {
    const pages = [];
    const text =
      "| Date | Type | Event | Source |\n|---|---|---|---|\n| 2025-03-01 | Money | Old | note |\n| 2026-02-01 | Money | Newer | note |\n| 2026-12-20 | Money | Ahead | note |";
    buildListPages({ ...base, timeline: text }, pages);
    const body = pages.find((x) => x.id === "timeline").body;
    const past = body.split(/What\S{1,5}s happened/)[1];
    assert.ok(past.indexOf("<h3>2026") < past.indexOf("Newer") && past.indexOf("Newer") < past.indexOf("<h3>2025"));
    assert.ok(past.indexOf("<h3>2025") < past.indexOf("Old"));
    assert.match(past, /<span class="tl-date">Feb\. 1<\/span>/);
    const up = body.split(/What\S{1,5}s happened/)[0];
    assert.ok(up.indexOf("<h3>2026") < up.indexOf("Ahead")); // coming up is grouped by year too
    assert.match(up, /<span class="tl-date">Dec\. 20<\/span>/);
  });
  it("leaves a key row that isn't a public meeting out of the meetings feed", () => {
    const files = [];
    const text = "| Date | Type | Event | Source |\n|---|---|---|---|\n| 2026-12-20 | Money | Budget | note |";
    buildListPages({ ...base, timeline: text, files }, []);
    assert.ok(!files.find((f) => f.path === "/meetings.ics").text.includes("BEGIN:VEVENT"));
    assert.ok(files.find((f) => f.path === "/timeline.ics").text.includes("BEGIN:VEVENT"));
  });
  it("collapses minor rows under each section, with their reason, and offers the feed's subscribe buttons", () => {
    const pages = [];
    const minor = (d) => `| ${d} | Public meeting | Committee meets: Media (minor: no K-12 funding item) | note |`;
    const text = `| Date | Type | Event | Source |\n|---|---|---|---|\n${minor("2026-12-01")}\n| 2026-12-20 | Public meeting | Key | note |\n${minor("2026-12-21")}`;
    const files = [];
    buildListPages({ ...base, timeline: text, files }, pages);
    const body = pages.find((x) => x.id === "timeline").body;
    const [ahead, past] = body.split(/What\S{1,5}s happened/);
    // the feed holds the key row ahead only
    const ics = files.find((f) => f.path === "/timeline.ics").text;
    assert.equal(ics.match(/BEGIN:VEVENT/g).length, 1);
    assert.match(ics, /SUMMARY:Key/);
    // the meetings feed: key public meetings ahead, with its own buttons
    const meetings = files.find((f) => f.path === "/meetings.ics").text;
    assert.equal(meetings.match(/BEGIN:VEVENT/g).length, 1);
    assert.match(meetings, /X-WR-CALNAME:Oregon Ed Trail: committee meetings on K-12 funding/);
    assert.match(ahead, /href="webcal:\/\/oregonedtrail\.org\/meetings\.ics"/);
    assert.match(ahead, /<span class="tl-type tl-public-meeting">Public meeting<\/span> Key/);
    assert.match(ahead, /href="webcal:\/\/oregonedtrail\.org\/timeline\.ics"/);
    assert.match(
      ahead,
      /href="https:\/\/calendar\.google\.com\/calendar\/r\?cid=webcal%3A%2F%2Foregonedtrail\.org%2Ftimeline\.ics"/,
    );
    assert.match(ahead, /<details class="tl-minor"><summary>1 minor meeting<\/summary>/);
    assert.match(ahead, /Media <em>\(Minor: no K-12 funding item\.\)<\/em>/);
    assert.ok(ahead.indexOf("Key") < ahead.indexOf("tl-minor"));
    assert.match(past, /<details class="tl-minor"><summary>1 minor meeting<\/summary>/);
    assert.ok(!body.includes("(minor:"));
  });
});

describe("What's new", () => {
  const ctx = {
    ...base,
    updates: [
      { date: "2026-01-05", kind: "research", text: "Oldest", page: "", pr: "" },
      { date: "2026-02-01", kind: "research", text: "Same day first row", page: "", pr: "" },
      { date: "2026-02-01", kind: "research", text: "Same day later row", page: "", pr: "" },
      { date: "2026-03-09", kind: "research", text: "Newest", page: "", pr: "" },
    ],
  };
  it("lists newest first, and the later row first on one date", () => {
    const pages = [];
    buildListPages(ctx, pages);
    const html = pages.find((x) => x.id === "updates").body;
    const at = ["Newest", "Same day later row", "Same day first row", "Oldest"].map((t) => html.indexOf(t));
    assert.ok(at[0] > 0 && at.every((n, i) => i === 0 || n > at[i - 1]), at.join());
  });
  // A row's page column: files and site addresses, on What's new and on the home page's cards
  const linked = (page) => ({
    ...base,
    start: "# T\n\nIntro.\n\n- x **A:** a → `topics/a.md`\n",
    FILE_ENTITY: { "topics/a.md": "topic:a", "visuals/v.json": "visual:v" },
    entities: {
      "topic:a": { kind: "Topic", icon: "topic", title: "Alpha", url: "/topics/a/", lines: [] },
      "visual:v": { kind: "Chart", icon: "chart", title: "A chart", url: "/visuals/v/", lines: [] },
    },
    updates: [{ date: "2026-02-01", kind: "research", text: "Changed.", page, pr: "7" }],
  });
  const updatesBody = (ctx) => {
    const pages = [];
    buildListPages(ctx, pages);
    return pages.find((x) => x.id === "updates").body;
  };
  const LINKED =
    /→ <a href="\/topics\/a\/#sec" data-card="topic:a">Alpha<\/a>, <a href="\/visuals\/v\/" data-card="visual:v">A chart<\/a>, <a href="\/timeline\/">Timeline<\/a>, <a href="\/bills\/">Bills tracker<\/a>/;
  const PAGES = "topics/a.md#sec; visuals/v.json;timeline.md;/bills/";
  it("links every page a row names, then its pull request", () =>
    assert.match(updatesBody(linked(PAGES)), new RegExp(`${LINKED.source} · <a href="[^"]+/pull/7">#7</a>`)));
  it("links the same pages on the home page's card", () =>
    assert.match(
      buildHome(linked(PAGES)).html,
      new RegExp(`<p>Changed\\.</p><p class="up-links">${LINKED.source}</p>`),
    ));
  it("leaves the links out for a row with no page", () => {
    assert.ok(!updatesBody(linked("")).includes("→"));
    assert.ok(!buildHome(linked("")).html.includes("up-links"));
  });
  it("sends a row with the bill tracker's old address to the new one", () =>
    assert.match(updatesBody(linked("/tools/bills/")), /<a href="\/bills\/">Bills tracker<\/a>/));
  it("throws on a page the site doesn't have", () =>
    assert.throws(() => updatesBody(linked("/nope/")), /analysis\/updates\.csv: \/nope\/ has no page/));
});

describe("home", () => {
  it("throws, naming START.md, when it has no # title", () =>
    assert.throws(() => buildHome({ ...base, start: "No title" }), /analysis\/START\.md: no # title/));
  it("throws, naming START.md and the line, on an entry point that isn't **Name:** text → `file`", () =>
    assert.throws(
      () => buildHome({ ...base, start: "# T\n\nIntro.\n\n- x Alpha, no arrow\n" }),
      /analysis\/START\.md: entry point "x Alpha, no arrow"/,
    ));
  it("throws, naming START.md, on an entry point to a file with no page", () =>
    assert.throws(
      () => buildHome({ ...base, start: "# T\n\nIntro.\n\n- x **A:** a → `nope.md`\n" }),
      /analysis\/START\.md: entry point nope\.md has no page/,
    ));
  const START = ["# Home title", "", "Intro.", "", "- x **Alpha:** the first → `topics/a.md`", ""].join("\n");
  const ctx = (timeline) => ({
    ...base,
    start: START,
    timeline,
    FILE_ENTITY: { "topics/a.md": "topic:a" },
    entities: { "topic:a": { kind: "Topic", icon: "topic", title: "Alpha", url: "/topics/a/", lines: [] } },
  });
  const rows = (...r) => r.map(([d, e]) => `| ${d} | Key dates | ${e} | note |`).join("\n");
  it('picks "Coming up" as the first timeline row on or after today', () => {
    const html = buildHome(ctx(rows(["2026-12-10", "Past"], ["2026-12-12", "Today"], ["2027-01-05", "Later"]))).html;
    assert.match(
      html,
      /<h2 id="coming-up">Today<\/h2><p class="cu-event"><span class="cu-clamp"><strong>Dec\. 12, 2026:<\/strong> Today<\/span> note/,
    );
    assert.ok(!html.includes("Past") && !html.includes("Later"));
  });
  it('says "Coming up" for a row after today', () =>
    assert.match(buildHome(ctx(rows(["2027-01-05", "Later"]))).html, /<h2 id="coming-up">Coming up<\/h2>/));
  it("skips minor rows", () => {
    const html = buildHome(
      ctx(rows(["2026-12-12", "Small (minor: no K-12 funding item)"], ["2026-12-13", "Big"])),
    ).html;
    assert.match(html, /<strong>Dec\. 13, 2026:<\/strong> Big<\/span> note/);
    assert.ok(!html.includes("Small"));
  });
  it("keeps the end month of a range across months", () =>
    assert.match(
      buildHome(ctx(rows(["2027-01-30 to 02-02", "Session"]))).html,
      /<strong>Jan\. 30-Feb\. 2, 2027:<\/strong>/,
    ));
  it("shows a row's bold headline, as plain text, unclamped", () => {
    const html = buildHome(
      ctx(rows(["2026-12-12", "**[Wagner](/people/wagner/) names chairs** (the Senate's): a long list"])),
    ).html;
    assert.match(
      html,
      /<p class="cu-event"><span><strong>Dec\. 12, 2026:<\/strong> Wagner names chairs<\/span> note<\/p>/,
    );
    assert.ok(!html.includes("long list"));
  });
  it("shows a row without a headline as plain text, clamped", () =>
    assert.match(
      buildHome(ctx(rows(["2026-12-12", "[Kotek](/people/kotek/) acts: a & b"]))).html,
      /<p class="cu-event"><span class="cu-clamp"><strong>Dec\. 12, 2026:<\/strong> Kotek acts: a &#38; b<\/span> note<\/p>/,
    ));
  it("leaves Coming up out when every row is past", () =>
    assert.ok(!buildHome(ctx(rows(["2026-12-10", "Past"]))).html.includes("Coming up")));
  const guide = {
    kind: "Guide",
    icon: "guide",
    title: "Gee",
    url: "/guides/g/",
    lines: [],
    description: "About gee.",
    text: `# Gee\n\nIntro [SRC:x.pdf p.1].\n\n## 1. First step {#first}\n\n${"word ".repeat(397)}\n\n## 2. Second's step\n\n## Where to go next\n`,
  };
  const withGuide = (start) =>
    buildHome({
      ...ctx(rows(["2026-12-10", "Past"])),
      start,
      FILE_ENTITY: { "topics/a.md": "topic:a", "guides/g.md": "guide:g" },
      entities: { ...ctx("").entities, "guide:g": guide },
    });
  it("lists each guide with its numbered steps and a reading time at 200 words a minute", () => {
    const { html } = withGuide(START);
    assert.match(html, /Guide · 2 steps · about 2 minutes/);
    assert.match(
      html,
      /<h3 class="g-title"><a href="\/guides\/g\/"[^>]*>Gee<\/a><\/h3><p class="g-desc">About gee\.<\/p>/,
    );
    assert.match(html, /<ol class="g-steps"><li>First step<\/li><li>Second&#39;s step<\/li><\/ol>/);
  });
  it("turns a hero paragraph of links into buttons, the first one primary, and an image into the hero's art", () => {
    const start = START.replace(
      "Intro.",
      "Intro.\n\n[Go](guides/g.md) · [Also](about.md)\n\n![A drawing](/assets/hero.png)",
    );
    const { hero } = withGuide(start);
    assert.match(
      hero,
      /<p class="cta"><a class="cta-1" href="\/guides\/g\/"[^>]*>Go<\/a><a class="cta-2" href="\/about\/">Also<\/a><\/p>/,
    );
    assert.match(hero, /<div class="hero-art"><img src="\/assets\/hero.png" alt="A drawing"/);
    assert.match(hero, /class="hero has-art"/);
    assert.ok(!withGuide(START).hero.includes("has-art"));
  });
});

describe("renderTimelineMarkdown", () => {
  const head = "| Date | Type | Event | Source |\n|---|---|---|---|\n";
  const text = `# T\n\n${head}| 2026-08 | Key dates | A | s |\n| 2026-11-16 | Money | B | s |\n| 2026-12-01 to 12-05 | Districts | C | s |\n\nEnd\n`;
  it("splits rows at today, puts past rows newest first under year headings and writes AP dates", () => {
    const md = renderTimelineMarkdown(text, "2026-12-01");
    assert.ok(md.startsWith("# T\n\n## Coming up\n\n"));
    assert.ok(md.endsWith("\n\nEnd\n"));
    assert.match(
      md,
      /<span class="tl-date">Dec\. 1-5<\/span> \| <span class="tl-type tl-districts">Districts<\/span> C s \|/,
    );
    assert.ok(!md.includes("| Source |")); // the source ends the event: two columns
    const past = md.slice(md.indexOf("## What's happened"));
    assert.match(past, /### 2026 \{#y2026\}/);
    const up = md.slice(0, md.indexOf("## What's happened"));
    assert.match(up, /### 2026 \{#up2026\}/);
    assert.ok(past.indexOf("Nov. 16<") < past.indexOf("August<"));
  });
  it("throws on a table without the Type column", () =>
    assert.throws(
      () =>
        renderTimelineMarkdown(
          "| Date | Event | Source |\n|---|---|---|\n| 2026-08 | Key dates | A | s |",
          "2026-12-01",
        ),
      /must start \| Date \| Type/,
    ));
  it("keeps both years on a range ahead that runs into the next year", () =>
    assert.match(
      renderTimelineMarkdown(`${head}| 2026-12-30 to 01-02 | Key dates | R | s |\n`, "2026-12-01"),
      /### 2026 \{#up2026\}[\s\S]*Dec\. 30, 2026-Jan\. 2, 2027/,
    ));
  it("leaves out Coming up when nothing is ahead", () =>
    assert.ok(!renderTimelineMarkdown(text, "2027-01-01").includes("Coming up")));
});

describe("topic positions", () => {
  const people = [{ id: "kotek" }, { id: "lieber" }];
  const mechanisms = [
    { id: "esf", name: "ESF" },
    { id: "rdf", name: "RDF" },
    { id: "pers", name: "PERS" },
    { id: "ssf", name: "SSF" },
  ];
  const pos = (actor, date, stance, source, mechs, about = "") => ({
    actor,
    date,
    stance,
    source,
    mechanisms: mechs,
    about,
  });
  const positions = [
    pos("kotek", "2026-04", "Open to it", "[SRC:a.pdf p.2]", "esf"),
    pos("lieber", "2026-05-07", "No reason", "[NEWS:n-1]", "esf;rdf"),
    pos("Oregon Business & Industry", "2026", "Against", "[SRC:b.pdf]", "rdf"),
    pos("kotek", "2026-12-01", "Elsewhere", "[SRC:c.pdf]", "ssf"),
    pos("kotek", "2026-11-12", "Backs the bridge", "[NEWS:k-2] [NEWS:k-3]", "esf", "bridge"),
    pos("kotek", "2026-12-05", "Still backs it", "[NEWS:k-4]", "esf", "bridge"),
    pos("lieber", "2026-11-02", "Backs the buy-down", "[NEWS:l-2]", "esf", "pers"),
    pos("Senate Republican Caucus", "2026-11-12", "Against the bridge", "[NEWS:s-1]", "esf", "bridge"),
  ];
  const proposals = [
    {
      id: "pers",
      proposal: "Buy down PERS",
      proposed_by: "PPS; lieber",
      date: "2026-11-02",
      mechanisms: "esf;pers",
      amount: "$500M",
      source: "[NEWS:o-1]",
    },
    {
      id: "bridge",
      proposal: "Use it as a bridge",
      proposed_by: "kotek",
      date: "2026-11-12",
      mechanisms: "esf",
      amount: "",
      source: "[NEWS:k-2]",
    },
  ];
  const ctx = { people, positions, proposals, mechanisms };
  const tags = (kind, ...ms) =>
    `<span class="pos-tags"><span class="pos-tag pos-tag-${kind.toLowerCase()}">${kind}</span> ${ms.map((m) => `<span class="pos-tag">${m}</span>`).join(" ")}<span class="vh">: </span></span>`;
  it("lists the rows on the page's mechanisms, newest first, tagged; a sole proposer's same-day stance merges into the proposal", () =>
    assert.equal(
      renderPositionsMarkdown(ctx, ["esf", "rdf"]),
      [
        "## Positions on record {#positions}",
        "",
        `- ${tags("Stance", "ESF")}[[kotek]], Dec. 5, 2026: Still backs it. [NEWS:k-4]`,
        `- ${tags("Proposal", "ESF")}[[kotek]], Nov. 12, 2026: Backs the bridge. [NEWS:k-2] [NEWS:k-3]`,
        `- ${tags("Stance", "ESF")}Senate Republican Caucus, Nov. 12, 2026: Against the bridge. [NEWS:s-1]`,
        `- ${tags("Proposal", "ESF", "PERS")}PPS, [[lieber]], Nov. 2, 2026: Buy down PERS ($500M). [NEWS:o-1]`,
        `- ${tags("Stance", "ESF")}[[lieber]], Nov. 2, 2026: Backs the buy-down. [NEWS:l-2]`,
        `- ${tags("Stance", "ESF", "RDF")}[[lieber]], May 7, 2026: No reason. [NEWS:n-1]`,
        `- ${tags("Stance", "ESF")}[[kotek]], April 2026: Open to it. [SRC:a.pdf p.2]`,
        `- ${tags("Stance", "RDF")}Oregon Business &#38; Industry, 2026: Against. [SRC:b.pdf]`,
        "",
      ].join("\n"),
    ));
  it("puts the card before What the sources say, or at the end without it", () => {
    assert.equal(
      addCardsMarkdown("# T\n\n## Analysis\n\nA\n\n## What the sources say\n\nB\n", "P\n"),
      "# T\n\n## Analysis\n\nA\n\nP\n\n## What the sources say\n\nB\n",
    );
    assert.equal(addCardsMarkdown("# T\n\nA\n", "P\n"), "# T\n\nA\n\nP\n");
    assert.equal(addCardsMarkdown("# T\n", ""), "# T\n");
  });
  it("is empty for a page with no matching rows", () => assert.equal(renderPositionsMarkdown(ctx, ["qem"]), ""));
  it("is empty for a page with no mechanisms", () => assert.equal(renderPositionsMarkdown(ctx, []), ""));
});

describe("sources page", () => {
  it("links a document's original, or says it isn't posted online", () => {
    const manifest = {
      "ode/a.pdf": { url: "https://ode.test/a", final_url: "" },
      "ode/b.txt": { url: "", final_url: "" },
    };
    const pages = [];
    buildListPages({ ...base, manifest }, pages);
    const { body } = pages.find((p) => p.url === "/sources/");
    assert.match(body, /<a href="https:\/\/ode\.test\/a">Original<\/a>/);
    assert.match(body, /<strong>b\.txt<\/strong> · Original not posted online · <a href="[^"]+">Archived copy/);
    assert.ok(!body.includes('href=""'));
  });
});
