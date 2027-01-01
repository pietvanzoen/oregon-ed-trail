// The bills tracker's pages (src/_includes/archive/pages/bills.js), on two small made-up sessions
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildStages, parseBillTexts } from "../src/_includes/archive/bills.js";
import { buildBillPages } from "../src/_includes/archive/pages/bills.js";

const bill = (b) => ({
  bill: "HB1",
  catch_line: "Studies schools.",
  status: "stopped",
  chamber: "H",
  committee: "Education",
  subcommittee: null,
  steps: { committee: null, first_chamber: null, second_chamber: null, governor: null },
  last_action: { date: "2025-06-27", chamber: "H", text: "In committee upon adjournment." },
  next_meeting: null,
  chapter: null,
  sponsors: { chief: [], regular: [] },
  committee_votes: [],
  documents: [],
  history: [{ date: "2025-06-27", chamber: "H", text: "In committee upon adjournment." }],
  ...b,
});
const TEXT = "# A study of schools\n\n## In short\n\nIt studies schools.\n\n## What the bill does\n\nA study.\n";
const base = {
  srcInfo: {},
  news: {},
  derived: {},
  dataRows: {},
  visuals: {},
  FILE_ENTITY: {},
  termRes: [],
  entities: {},
  today: "2027-03-01",
  people: [],
  committees: [],
  positions: [],
  proposals: [],
  mechanisms: [],
  quotes: [],
  files: [],
  billNotes: [],
  voteExplanations: [],
  stages: buildStages([{ stage: "ended", pattern: "upon adjournment" }]),
  billFiles: {
    "2025R1.json": { session: "2025R1", refreshed: "2025-12-25", bills: [bill({}), bill({ bill: "SB20" })] },
    "2027R1.json": { session: "2027R1", refreshed: "2027-03-01", bills: [bill({ status: "hearing", history: [] })] },
  },
};
const build = ({ billTexts = {}, ...ctx } = {}) => {
  const pages = [];
  buildBillPages({ ...base, texts: parseBillTexts(billTexts), ...ctx }, pages);
  return Object.fromEntries(pages.map((p) => [p.url, p]));
};
const headings = (p) => [...p.body.matchAll(/<h2>(.*?)<\/h2>/g)].map((m) => m[1]);

describe("bill pages: addresses", () => {
  it("gives the diagram's link on a list its hover card", () => {
    const id = "visual:how-a-bill-moves";
    const card = { title: "How a bill becomes law", url: "/visuals/how-a-bill-moves/" };
    const p = build({ entities: { [id]: card } })["/bills/2025/"];
    assert.ok(p.sideTop.includes(`data-card="${id}"`));
    assert.equal(p.cards[id], card);
  });

  it("puts the sessions at /bills/, each session's list under its year, and the session in every bill's", () =>
    assert.deepEqual(Object.keys(build()).sort(), [
      "/bills/",
      "/bills/2025/",
      "/bills/2025/hb-1/",
      "/bills/2025/sb-20/",
      "/bills/2027/",
      "/bills/2027/hb-1/",
    ]));
  it("leads a list's breadcrumb to the sessions, and a bill's to its own session's list too", () => {
    const pages = build();
    assert.deepEqual(pages["/bills/2025/"].crumbs.at(-1), ["Bills", "/bills/"]);
    assert.deepEqual(pages["/bills/2025/hb-1/"].crumbs.slice(-2), [
      ["Bills", "/bills/"],
      ["2025 session", "/bills/2025/"],
    ]);
  });
});

it("bill pages: the search title has our name for the bill when there is one, the description how it ended", () => {
  const pages = build({ billTexts: { "2025R1-HB1.md": TEXT } });
  const [ours, other] = ["hb-1", "sb-20"].map((b) => pages[`/bills/2025/${b}/`]);
  assert.deepEqual(
    [ours.seo, other.seo],
    ["Oregon HB 1 (2025): A study of schools", "Oregon SB 20 (2025): status and votes"],
  );
  assert.match(other.description, /^Oregon SB 20 \(2025\) didn't become law\. Summary: /);
});

describe("bill pages: the sessions", () => {
  const cards = (p) => p.body.split("<section").slice(1, -1);
  it("lists every session, newest first, with its length and its numbers", () => {
    const [now, past, ...rest] = cards(build()["/bills/"]);
    assert.equal(rest.length, 0);
    assert.match(
      now,
      /<a href="\/bills\/2027\/">2027 session<\/a>.*Long session, up to 160 days · Updated March 1, 2027/,
    );
    assert.match(now, /<strong>1<\/strong> bill<.*<strong>1<\/strong> waiting for a hearing/);
    assert.match(past, /2025 session<\/a><\/h2><p class="box-note">Long session, up to 160 days<\/p>/);
    assert.match(past, /<strong>2<\/strong> bills<.*<strong>0<\/strong> became law<.*<strong>2<\/strong> died/);
    const icons = (s) =>
      [...s.matchAll(/<li( class="is-stop")?>.*?#i-(\w+)/g)].map((m) => m[2] + (m[1] ? ", quiet" : ""));
    assert.deepEqual(
      [icons(now), icons(past)],
      [
        ["bill", "law", "hearing"],
        ["bill", "law", "stop, quiet"],
      ],
    );
  });
  it("gives a special session no length, and links the school funding bills when there are any", () => {
    const bills = [bill({ catch_line: "Raises the State School Fund." })];
    const file = { session: "2025S1", refreshed: "2025-12-25", bills };
    const [card] = cards(build({ billFiles: { "2025S1.json": file } })["/bills/"]);
    assert.doesNotMatch(card, /box-note/);
    assert.match(card, /href="\/bills\/2025s1\/\?show=funding">See the school funding bills \(1\)/);
    assert.doesNotMatch(cards(build()["/bills/"])[0], /show=funding/);
  });
  it("opens a session's list with the numbers on its card", () => {
    const pages = build();
    const stats = (html) => html.match(/<ul class="bill-stats">.*?<\/ul>/)[0];
    const [card] = cards(pages["/bills/"]);
    assert.equal(stats(pages["/bills/2027/"].body), stats(card));
  });
  it("explains died above a list that counts bills that did, and only there", () => {
    const pages = build();
    const explained = (url) => /Died means/.test(pages[url].body);
    assert.deepEqual(["/bills/2025/", "/bills/2027/", "/bills/"].map(explained), [true, false, false]);
  });
  it("says how fresh a list is at the top only while a bill can still move, and always at the bottom", () => {
    const pages = build();
    const count = (url) => pages[url].body.match(/class="bill-asof">Updated /g).length;
    assert.equal(count("/bills/2027/"), 2);
    assert.equal(count("/bills/2025/"), 1);
  });
});

describe("bill pages: a session with no bills yet", () => {
  const row = (event, start, end, status) => ({ event, start, end, status, source: "" });
  const dataRows = {
    "data/budget_calendar/session-2027": row("Longest session", "2027-01-19", "2027-06-27", "set by law"),
    "data/budget_calendar/intro-deadline-2027": row("Bill introduction deadline", "2027-02-23", "", "tentative"),
  };
  const { "2025R1.json": past, "2027R1.json": now } = base.billFiles;
  const before = { dataRows, today: "2026-12-27", billFiles: { "2025R1.json": past } };
  const toText = (html) => html.replace(/<[^>]+>/g, "");
  it("has a page at its list's address, with its dates and the earlier sessions", () => {
    const p = build(before)["/bills/2027/"];
    assert.equal(p.title, "Education bills in the 2027 session");
    const text = toText(p.body);
    assert.match(text, /No 2027 bills are listed yet\. The session starts Jan\. 19, 2027\./);
    assert.match(text, /Feb\. 23, 2027: Deadline to introduce bills, except a few per legislator \(not final\)/);
    assert.match(text, /June 27, 2027: Last day/);
    assert.match(text, /can change until/);
    assert.doesNotMatch(text, /Session starts \(not final\)/);
    assert.match(p.body, /<a href="\/bills\/2025\/">2025 session<\/a>: 2 bills, 0 became law/);
  });
  it("lists the session's drafts, if it has any", () => {
    const drafts = {
      "data/bill_drafts/lc-9-2027": { session: "2027R1", draft: "LC 9", summary: "Studies schools", source: "" },
      "data/bill_drafts/lc-8-2029": { session: "2029R1", draft: "LC 8", summary: "Studies roads", source: "" },
    };
    const get = (rows) => toText(build({ ...before, dataRows: rows })["/bills/2027/"].body);
    const text = get({ ...dataRows, ...drafts });
    assert.match(text, /Drafts posted so far.*LC 9: Studies schools/s);
    assert.doesNotMatch(text, /LC 8/);
    assert.doesNotMatch(get(dataRows), /Drafts posted/);
  });
  it("comes first among the sessions, with no numbers", () => {
    const [card, next] = build(before)["/bills/"].body.split("<section").slice(1);
    assert.match(card, /<a href="\/bills\/2027\/">2027 session<\/a>/);
    assert.match(card, /No bills listed yet/);
    assert.doesNotMatch(card, /bill-stats/);
    assert.match(next, /2025 session/);
  });
  it("says the session started once it has, and drops the note when the dates are adopted", () => {
    const adopted = { ...dataRows["data/budget_calendar/intro-deadline-2027"], status: "set by law" };
    const rows = { ...dataRows, "data/budget_calendar/intro-deadline-2027": adopted };
    const text = toText(build({ ...before, today: "2027-01-19", dataRows: rows })["/bills/2027/"].body);
    assert.match(text, /The session started Jan\. 19, 2027\./);
    assert.doesNotMatch(text, /not final/);
  });
  it("gives way to the real list when the session's file arrives", () => {
    const pages = [];
    buildBillPages({ ...base, ...before, texts: {}, billFiles: { "2025R1.json": past, "2027R1.json": now } }, pages);
    const at = pages.filter((p) => p.url === "/bills/2027/");
    assert.equal(at.length, 1);
    assert.match(at[0].body, /bill-group/);
  });
});

describe("bill pages: sections", () => {
  it("leaves out the sections a bill has nothing for", () =>
    assert.deepEqual(headings(build()["/bills/2025/hb-1/"]), ["Sponsors", "What has happened"]));
  it("puts the Legislature's summary above the status, unless our name for the bill already says what it does", () => {
    const [ours, other] = ["hb-1", "sb-20"].map(
      (b) => build({ billTexts: { "2025R1-HB1.md": TEXT } })[`/bills/2025/${b}/`],
    );
    assert.match(other.lead, /^<section [^>]*><h2 id="summary-h">The Legislature's summary<.*bill-status/);
    assert.doesNotMatch(ours.lead, /summary-h/);
    assert.equal(headings(ours)[0], "The Legislature's summary");
  });
  it("says what's next only while a bill can still move", () => {
    const pages = build();
    assert.match(pages["/bills/2027/hb-1/"].lead, /What's next/);
    assert.doesNotMatch(pages["/bills/2025/hb-1/"].lead, /What's next/);
  });
  it("says what a bill that died would have done, and what a live one does", () => {
    const pages = build({ billTexts: { "2025R1-HB1.md": TEXT, "2027R1-HB1.md": TEXT } });
    assert.ok(headings(pages["/bills/2025/hb-1/"]).includes("What the bill would have done"));
    assert.ok(headings(pages["/bills/2027/hb-1/"]).includes("What the bill does"));
  });
  it("lists what happened oldest first, in the main steps and in all of them, and says so", () => {
    const history = [
      { date: "2025-01-13", chamber: "H", text: "First reading." },
      { date: "2025-02-19", chamber: "H", text: "Hearing held." },
      { date: "2025-06-27", chamber: "H", text: "In committee upon adjournment." },
    ];
    const file = { session: "2025R1", refreshed: "2025-12-25", bills: [bill({ history })] };
    const stages = buildStages([
      { stage: "hearing", pattern: "^Hearing" },
      { stage: "ended", pattern: "upon adjournment" },
    ]);
    const { body } = build({ stages, billFiles: { "2025R1.json": file } })["/bills/2025/hb-1/"];
    const [main, all] = body
      .split("See all 3 actions")
      .map((html) => [...html.matchAll(/class="bill-day">(.*?), 2025</g)].map((m) => m[1]));
    assert.deepEqual(main, ["Feb. 19", "June 27"]);
    assert.deepEqual(all, ["Jan. 13", "Feb. 19", "June 27"]);
    assert.match(body, /The main steps, oldest first/);
  });
  it("says vetoed, not died, for a bill the Governor vetoed", () => {
    const steps = {
      committee: "2025-02-01",
      first_chamber: "2025-03-01",
      second_chamber: "2025-04-01",
      governor: null,
    };
    const history = [{ date: "2025-07-01", chamber: null, text: "Governor vetoed." }];
    const file = {
      session: "2025R1",
      refreshed: "2025-12-25",
      bills: [bill({}), bill({ bill: "HB2", chamber: null, committee: null, steps, history })],
    };
    const pages = build({ billFiles: { "2025R1.json": file } });
    const status = (n) => pages[`/bills/2025/hb-${n}/`].lead.replace(/<[^>]+>/g, " ");
    assert.match(status(1), /Died/);
    assert.match(status(2), /Vetoed/);
    assert.doesNotMatch(status(2), /[Dd]ied/);
    const list = pages["/bills/2025/"].body;
    assert.match(list, /Governor<span class="vh">: vetoed here/);
    assert.match(list, /Committee<span class="vh">: died here/);
  });
  it("says a bill voted down can be voted on again, until the session is over", () => {
    const stages = buildStages([{ stage: "floor-failed", pattern: "Failed\\.$" }]);
    const lost = bill({
      committee: null,
      history: ["Third reading. Failed.", "Lee served notice of possible reconsideration."].map((text) => ({
        date: "2027-02-20",
        chamber: "H",
        text,
      })),
    });
    const read = (...others) => {
      const file = { session: "2027R1", refreshed: "2027-03-01", bills: [lost, ...others] };
      return build({ stages, billFiles: { "2027R1.json": file } })["/bills/2027/hb-1/"];
    };
    const open = read(bill({ bill: "HB2", status: "hearing", history: [] }));
    const during = open.lead;
    assert.match(open.description, /hasn't become law yet/);
    assert.match(during, /What's next<\/dt><dd>It can move only if the House agrees to vote on it again\./);
    assert.doesNotMatch(during, /How it ended|[Dd]ied|didn't become law/);
    assert.match(read().lead, /How it ended<\/dt><dd>Died on the floor\./);
    assert.doesNotMatch(read().lead, /What's next/);
    assert.match(read().description, /didn't become law/);
  });
  it("uses our name for a bill we wrote about", () =>
    assert.equal(
      build({ billTexts: { "2025R1-HB1.md": TEXT } })["/bills/2025/hb-1/"].title,
      "HB 1 (2025): A study of schools",
    ));
  it("says the draft number the bill had, on its page and for the list's search, when the records have one", () => {
    const file = { session: "2025R1", refreshed: "2025-12-25", bills: [bill({ lc: 779 }), bill({ bill: "HB2" })] };
    const p = build({ billFiles: { "2025R1.json": file } });
    assert.match(p["/bills/2025/hb-1/"].lead, /Drafted as LC 779 before it got a bill number\./);
    assert.doesNotMatch(p["/bills/2025/hb-2/"].lead, /Drafted as/);
    assert.equal(p["/bills/2025/"].body.match(/data-lc="[^"]*"/g).join(), 'data-lc="779"');
  });
  it("escapes the Legislature's text", () => {
    const file = {
      session: "2025R1",
      refreshed: "2025-12-25",
      bills: [bill({ catch_line: "<b>Schools</b> & more." })],
    };
    const p = build({ billFiles: { "2025R1.json": file } })["/bills/2025/hb-1/"];
    assert.match(p.lead, /&#60;b&#62;Schools&#60;\/b&#62; &#38; more\./);
  });
});

describe("bill pages: what a bill's records and ours add", () => {
  const rich = bill({
    sponsors: { chief: ["Rep Ruiz"], regular: ["Sen Smith DB"] },
    committee_votes: [
      {
        committee: "House Committee on Education",
        date: "2025-02-24",
        votes: { Excused: ["Rep Cate"], Nay: ["Rep Dobson"], Aye: ["Rep Ruiz", "Rep Wright"] },
      },
    ],
    documents: [
      { name: "Fiscal (INTRO)", url: "https://x.test/a b.pdf" },
      { name: "Fiscal (INTRO)", url: "https://x.test/c.pdf" },
      { name: "Introduced", url: "https://x.test/i.pdf" },
    ],
  });
  const quote = { person: "lee", date: "2026-04", quote: "Good.", context: "On the bill", cite: "" };
  const position = { actor: "A group", date: "2025-02", stance: "For it", source: "", about: "a-proposal" };
  const ctx = {
    billFiles: {
      "2025R1.json": { session: "2025R1", refreshed: "2025-12-25", bills: [rich, bill({ bill: "SB20" })] },
    },
    people: [{ id: "lee", name: "Pat Lee", seats: [] }],
    entities: { "person:lee": { title: "Pat Lee", url: "/people/lee/", lines: [] } },
    quotes: [
      { ...quote, bills: ["2025R1-HB1"] },
      { ...quote, quote: "About another year's HB 1.", context: "On HB 1", date: "2025-03" },
    ],
    proposals: [{ id: "a-proposal", bill: "2025R1-HB1" }],
    positions: [position, { ...position, stance: "On something else", about: "other" }],
  };
  const pages = build(ctx);
  const { body } = pages["/bills/2025/hb-1/"];
  const text = body.replace(/<[^>]+>/g, "");
  it("is related to its sponsors' pages, not to those of members who only voted", () => {
    const people = [
      { id: "ruiz", name: "Ricki Ruiz", seats: [{ session: "2025R1", label: "Rep Ruiz" }] },
      { id: "wright", name: "Boomer Wright", seats: [{ session: "2025R1", label: "Rep Wright" }] },
    ];
    const entities = Object.fromEntries(people.map((p) => [`person:${p.id}`, { title: p.name, url: "/", lines: [] }]));
    const p = build({ ...ctx, quotes: [], people, entities })["/bills/2025/hb-1/"];
    assert.deepEqual([...p.refs], ["person:ruiz"]);
    assert.ok(p.body.includes('data-card="person:ruiz">Rep. Ricki Ruiz</a>')); // the title they had in that session
  });
  it("links each vote explanation, by the member's name in that session, and has no section without one", () => {
    const people = [{ id: "wright", name: "Boomer Wright", seats: [{ session: "2025R1", label: "Rep Wright" }] }];
    // appointed to the Senate during the session
    const both = ["Rep Gray", "Sen Gray"].map((label) => ({ session: "2025R1", label }));
    people.push({ id: "gray", name: "Lou Gray", seats: both });
    const entities = {
      "person:gray": { title: "Lou Gray", url: "/people/gray/", lines: [] },
      "person:wright": { title: "Boomer Wright", url: "/people/wright/", lines: [] },
    };
    const row = { bill: "2025R1-HB1", date: "2025-04-15", url: "https://x.test/HB%201%20Wright.pdf" };
    const voteExplanations = [
      { ...row, submitter: "Representative Boomer Wright" },
      { ...row, submitter: "Senator Al O'Dee", url: "https://x.test/dee.pdf" }, // no one here by that name
      { ...row, submitter: "Senator Lou Gray" },
      { ...row, submitter: "Senator Bea Fox", bill: "2023R1-HB1" }, // another session's HB 1
    ];
    const built = build({ ...ctx, quotes: [], people, entities, voteExplanations });
    const p = built["/bills/2025/hb-1/"];
    const list = p.body.split("<h2>Vote explanations</h2>")[1].match(/<ul>.*?<\/ul>/)[0];
    assert.equal(list.match(/<li>/g).length, 3);
    assert.ok(
      list.startsWith(
        '<ul><li><a href="/people/wright/" data-card="person:wright">Rep. Boomer Wright</a>: <a href="https://x.test/HB%201%20Wright.pdf">',
      ),
    );
    assert.equal(
      list.replace(/<li>/g, "|").replace(/<[^>]+>/g, ""),
      "|Rep. Boomer Wright: Explanation filed April 15, 2025 by Rep. Boomer Wright" +
        "|Sen. Al O&#39;Dee: Explanation filed April 15, 2025 by Sen. Al O&#39;Dee" +
        "|Sen. Lou Gray: Explanation filed April 15, 2025 by Sen. Lou Gray",
    );
    assert.ok(p.sourceFile.includes("analysis/data/vote_explanations.json"));
    const other = built["/bills/2025/sb-20/"];
    assert.ok(!headings(other).includes("Vote explanations"));
    assert.ok(!other.sourceFile.includes("analysis/data/vote_explanations.json"));
  });
  it("links the committees we have a page for by the Legislature's name", () => {
    const committees = [
      {
        code: "HED",
        short: "House Education",
        name: "House Committee on Education",
        url: "/committees/house-education/",
      },
    ];
    const entities = { "committee:HED": { title: "House Education Committee", lines: [] } };
    const p = build({ ...ctx, quotes: [], committees, entities })["/bills/2025/hb-1/"];
    const link = '<a href="/committees/house-education/" data-card="committee:HED">House Committee on Education</a>';
    assert.ok(p.body.includes(`<h3>${link}, `));
  });
  it("is related to the topics on its mechanisms and to the bills its text lists", () => {
    const topic = (mechanism) => ({ title: "T", url: "/", lines: ["L"], mechanisms: [mechanism] });
    const { refs } = build({
      ...ctx,
      quotes: [],
      billNotes: [{ id: "2025R1-HB1", mechanisms: "ssf", school_funding: "yes" }],
      mechanisms: [{ id: "ssf", name: "School fund" }],
      entities: { "topic:a": topic("ssf"), "topic:b": topic("esf") },
      billTexts: { "2025R1-HB1.md": `${TEXT}\n## Related bills\n\nSB 20\n` },
    })["/bills/2025/hb-1/"];
    assert.deepEqual([...refs].sort(), ["bill:2025R1-SB20", "topic:a"]);
  });
  it("names chief sponsors, then the others with their number", () =>
    assert.match(text, /Chief sponsors: Rep\. RuizAlso sponsored by \(1\): Sen\. D\.B\. Smith/));
  it("puts the party a sponsor had in the bill's session beside the name, there and on the list, but not in votes", () => {
    const seats = [
      { session: "2023R1", label: "Rep Ruiz", party: "I" },
      { session: "2025R1", label: "Rep Ruiz", party: "D" },
    ];
    const people = [{ id: "ruiz", name: "Ricki Ruiz", seats }];
    const entities = { "person:ruiz": { title: "Ricki Ruiz", url: "/", lines: [] } };
    const p = build({ ...ctx, quotes: [], people, entities });
    assert.equal(p["/bills/2025/hb-1/"].body.match(/Ricki Ruiz<\/a>&nbsp;\(D\)/g).length, 1);
    const [row, unsponsored] = p["/bills/2025/"].body.match(/<li class="bill-row".*?<ol/g);
    assert.match(row, /<span>Chief sponsor: Rep\.\u00a0Ruiz\u00a0\(D\)<\/span> <span>1 other sponsor<\/span>/);
    assert.doesNotMatch(unsponsored, /ponsor/);
  });
  it("counts a committee's votes as Yes, No, then the rest, with the names behind them", () =>
    assert.match(
      text,
      /Yes 2, No 1, Excused 1See how each member voted in the House Committee on EducationYes \(2\): Rep\. Ruiz, Rep\. WrightNo \(1\): Rep\. DobsonExcused \(1\): Rep\. Cate/,
    ));
  it("shows each kind of vote as a badge, in the counts and before the names", () => {
    const badges = ["badge is-yes", "badge is-no", "badge is-away"];
    assert.deepEqual(body.match(/badge is-\w+/g), [...badges, ...badges]);
  });
  it("puts the bill's own text first and numbers documents with the same name", () =>
    assert.match(text, /Bill as introducedFiscal on the introduced billFiscal on the introduced bill, 2$/));
  it("shows a quote tagged with the bill, whatever year it was said, and not one that only names its number", () => {
    assert.match(text, /Good\./);
    assert.doesNotMatch(text, /another year/);
  });
  it("finds a position through a proposal on the bill", () => {
    assert.match(text, /A group, February 2025: For it/);
    assert.doesNotMatch(text, /something else/);
  });
  it("offers only the filters that match a bill", () => {
    const list = pages["/bills/2025/"].body;
    assert.deepEqual(
      [...list.matchAll(/data-filter="(\w+)"/g)].map((m) => m[1]),
      ["house", "senate"],
    );
  });
  it("finds the bills sent to Ways and Means in the menu, not with a button, and counts them apart from school funding", () => {
    const sent = { history: [{ date: "2025-03-01", chamber: "H", text: "Referred to Ways and Means." }] };
    const fund = { catch_line: "Raises the State School Fund." };
    const bills = [
      bill(sent),
      bill({ bill: "HB2", ...fund }),
      bill({ bill: "HB3", ...sent, ...fund }),
      bill({ bill: "HB4" }),
    ];
    const file = { session: "2025R1", refreshed: "2025-12-25", bills };
    const committee = { code: "JWM", short: "Ways and Means Committee", url: "/committees/ways-and-means/" };
    const entities = { "committee:JWM": { title: committee.short, url: committee.url, lines: [] } };
    const list = build({ committees: [committee], entities, billFiles: { "2025R1.json": file } })["/bills/2025/"].body;
    assert.match(list, /data-filter="funding" [^>]*>School funding \(2\)/);
    assert.match(list, /<option value="committee=ways-and-means">Ways and Means \(2\)/);
    assert.doesNotMatch(list, /<button[^>]*>[^<]*Ways and Means/);
    const sentTag = "committee=ways-and-means";
    const tags = Object.fromEntries([...list.matchAll(/data-tags="(.*?)".*?hb-(\d)\//g)].map((m) => [m[2], m[1]]));
    assert.deepEqual(tags, { 1: `house ${sentTag}`, 2: "funding house", 3: `funding house ${sentTag}`, 4: "house" });
  });
  it("offers one committee or one sponsor, chief or not, each with its bills, and marks each bill's row", () => {
    const seats = (label) => [{ session: "2025R1", label }];
    const people = [
      { id: "ruiz", name: "Ricki Ruiz", seats: seats("Rep Ruiz") },
      { id: "deez", name: "Zoe Dee", seats: seats("Sen Dee") },
      { id: "deea", name: "Ann Dee", seats: seats("Rep Dee A") }, // the label alone would sort Ann after Zoe
      { id: "wright", name: "Boomer Wright", seats: seats("Rep Wright") }, // sponsored nothing
    ];
    const committees = [
      { code: "JWM", short: "Ways and Means Committee", url: "/committees/ways-and-means/" },
      { code: "HED", short: "House Education Committee", url: "/committees/house-education/" },
      { code: "SED", short: "Senate Education Committee", url: "/committees/senate-education/" }, // got nothing
    ];
    const cards = [
      ...people.map((p) => [`person:${p.id}`, { title: p.name, url: "/", lines: [] }]),
      ...committees.map((c) => [`committee:${c.code}`, { title: c.short, url: c.url, lines: [] }]),
    ];
    const sent = (...names) => names.map((n) => ({ date: "2025-03-01", chamber: "H", text: `Referred to ${n}.` }));
    const bills = [
      bill({
        sponsors: { chief: ["Rep Ruiz"], regular: ["Sen Dee", "Rep Dee A"] },
        history: sent("Education", "Ways and Means"),
      }),
      bill({
        bill: "HB2",
        sponsors: { chief: ["House Committee on Education"], regular: ["Rep Ruiz"] },
        history: sent("Education"),
      }),
      bill({ bill: "HB3", history: [] }),
    ];
    const billFiles = { "2025R1.json": { session: "2025R1", refreshed: "2025-12-25", bills } };
    const list = build({ people, committees, entities: Object.fromEntries(cards), billFiles })["/bills/2025/"].body;
    assert.deepEqual(
      [...list.matchAll(/<option value="(.*?)">(.*?)<\/option>/g)].map((m) => [m[1], m[2]]),
      [
        ["", "Any"],
        ["committee=ways-and-means", "Ways and Means (1)"],
        ["committee=house-education", "House Education (2)"],
        ["sponsor=deea", "Dee, Ann (1)"],
        ["sponsor=deez", "Dee, Zoe (1)"],
        ["sponsor=ruiz", "Ruiz, Ricki (2)"],
      ],
    );
    const picks = [...list.matchAll(/data-tags="(.*?)".*?hb-(\d)\//g)].map((m) => [m[2], m[1].match(/\S+=\S+/g)]);
    assert.deepEqual(Object.fromEntries(picks), {
      1: ["committee=ways-and-means", "committee=house-education", "sponsor=ruiz", "sponsor=deez", "sponsor=deea"],
      2: ["committee=house-education", "sponsor=ruiz"],
      3: null,
    });
    assert.doesNotMatch(build()["/bills/2025/"].body, /<select/); // nothing to choose
  });
  it("throws on a quote tagged with a bill that isn't on a list", () =>
    assert.throws(() => build({ quotes: [{ ...quote, bills: ["2025R1-HB9"] }] }), /2025R1-HB9: no such bill/));
});

describe("bill pages: what stops the build", () => {
  it("a text about a bill that isn't on the list", () =>
    assert.throws(() => build({ billTexts: { "2025R1-HB9.md": TEXT } }), /2025R1-HB9\.md: 2025R1-HB9: no such bill/));
  it("a related bill that isn't on the session's list", () =>
    assert.throws(
      () => build({ billTexts: { "2025R1-HB1.md": `${TEXT}\n## Related bills\n\nHB 9\n` } }),
      /related bill HB9 isn't on the 2025R1 list/,
    ));
});

describe("bill pages: the path's steps", () => {
  const file = { ...base.billFiles["2027R1.json"], bills: [] };
  const read = (...statuses) => {
    file.bills = statuses.map((status, i) => bill({ bill: `HB${i}`, status, history: [] }));
    const { body, sideTop } = build({ billFiles: { "2027R1.json": file } })["/bills/2027/"];
    return {
      body,
      sideTop,
      totals: [...sideTop.matchAll(/<span class="bill-total">(.*?)<\/span>/g)].map((m) => m[1]),
      links: [...sideTop.matchAll(/<a href="#([\w-]+)"><span class="bill-dot">/g)].map((m) => m[1]),
    };
  };
  it("counts each part's bills and links only the steps that have any, each to its group", () => {
    const { body, totals, links } = read("hearing", "hearing", "past-deadline", "law", "stopped");
    assert.deepEqual(totals, ["3 bills", "0 bills", "2 bills"]);
    assert.deepEqual(links, ["first-hearing", "first-deadline", "final-law", "final-stopped"]);
    for (const id of links) assert.match(body, new RegExp(`<section [^>]*id="${id}"`));
  });
  it("has no Died or vetoed or Past the deadline step once the session is over", () => {
    const { sideTop, links } = read("law", "stopped");
    assert.deepEqual(links, ["first-hearing", "final-law"]);
    assert.doesNotMatch(sideTop, /Past the deadline|Died or vetoed/);
  });
});
