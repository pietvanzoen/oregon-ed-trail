// The bills tracker's pages (src/_includes/archive/pages/bills.js), on two small made-up sessions
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildBillPages } from "../src/_includes/archive/pages/bills.js";
import { renderBillsEntry } from "../src/_includes/archive/pages/tools.js";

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
  positions: [],
  proposals: [],
  mechanisms: [],
  quotes: [],
  files: [],
  bills: [],
  billTexts: {},
  billStages: [{ stage: "ended", pattern: "upon adjournment" }],
  billStatus: {
    "2025R1.json": { session: "2025R1", refreshed: "2025-12-25", bills: [bill({}), bill({ bill: "SB20" })] },
    "2027R1.json": { session: "2027R1", refreshed: "2027-03-01", bills: [bill({ status: "hearing", history: [] })] },
  },
};
const build = (ctx = {}) => {
  const pages = [];
  buildBillPages({ ...base, ...ctx }, pages);
  return Object.fromEntries(pages.map((p) => [p.url, p]));
};
const headings = (p) => [...p.body.matchAll(/<h2>(.*?)<\/h2>/g)].map((m) => m[1]);

describe("bill pages: addresses", () => {
  it("puts the newest session's list at /tools/bills/, an older one's under its year, and the session in every bill's", () =>
    assert.deepEqual(Object.keys(build()).sort(), [
      "/tools/bills/",
      "/tools/bills/2025/",
      "/tools/bills/2025/hb-1/",
      "/tools/bills/2025/sb-20/",
      "/tools/bills/2027/hb-1/",
    ]));
  it("links each session's list to the others", () => {
    const pages = build();
    const links = (url) => [...pages[url].sideTop.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);
    assert.deepEqual(links("/tools/bills/"), [
      '<strong aria-current="page">2027 (long)</strong>',
      '<a href="/tools/bills/2025/">2025 (long)</a>',
    ]);
    assert.deepEqual(links("/tools/bills/2025/"), [
      '<a href="/tools/bills/">2027 (long)</a>',
      '<strong aria-current="page">2025 (long)</strong>',
    ]);
  });
  it("names the session in the title and in the Sessions card, even when it is the only one", () => {
    const one = build({ billStatus: { "2025R1.json": base.billStatus["2025R1.json"] } })["/tools/bills/"];
    assert.equal(one.title, "Education bills in the 2025 session");
    assert.match(one.body.split('id="how-h"')[1], /This is a long session: in odd-numbered years .* up to 160 days/);
    assert.match(one.sideTop, /<li><strong aria-current="page">2025 \(long\)<\/strong><\/li><\/ul>/);
  });
  it("says how fresh the list is at the top only while a bill can still move, and always at the bottom", () => {
    const pages = build();
    const parts = (url) => pages[url].body.split('id="how-h"').map((x) => /class="bill-asof">Updated /.test(x));
    assert.deepEqual(parts("/tools/bills/"), [true, true]);
    assert.deepEqual(parts("/tools/bills/2025/"), [false, true]);
  });
  it("lists the newest session on the Tools page, with earlier ones under it when there are any", () => {
    const both = renderBillsEntry(base.billStatus);
    assert.match(both, /^<li><a class="list-link" href="\/tools\/bills\/">Education bills in the 2027 session<\/a>/);
    assert.match(both, /Earlier sessions<\/p><ul class="parts".*<a href="\/tools\/bills\/2025\/">2025 session<\/a>/);
    assert.doesNotMatch(renderBillsEntry({ "2025R1.json": base.billStatus["2025R1.json"] }), /Earlier sessions/);
  });
  it("leads a bill's breadcrumb to its own session's list", () => {
    const pages = build();
    assert.equal(pages["/tools/bills/2025/hb-1/"].crumbs.at(-1)[1], "/tools/bills/2025/");
    assert.equal(pages["/tools/bills/2027/hb-1/"].crumbs.at(-1)[1], "/tools/bills/");
  });
});

describe("bill pages: sections", () => {
  it("leaves out the sections a bill has nothing for", () =>
    assert.deepEqual(headings(build()["/tools/bills/2025/hb-1/"]), [
      "The Legislature's summary",
      "Sponsors",
      "What has happened",
    ]));
  it("says what a stopped bill would have done, and what a live one does", () => {
    const pages = build({ billTexts: { "2025R1-HB1.md": TEXT, "2027R1-HB1.md": TEXT } });
    assert.ok(headings(pages["/tools/bills/2025/hb-1/"]).includes("What the bill would have done"));
    assert.ok(headings(pages["/tools/bills/2027/hb-1/"]).includes("What the bill does"));
  });
  it("uses our name for a bill we wrote about", () =>
    assert.equal(
      build({ billTexts: { "2025R1-HB1.md": TEXT } })["/tools/bills/2025/hb-1/"].title,
      "HB 1 (2025): A study of schools",
    ));
  it("escapes the Legislature's text", () => {
    const file = {
      session: "2025R1",
      refreshed: "2025-12-25",
      bills: [bill({ catch_line: "<b>Schools</b> & more." })],
    };
    const p = build({ billStatus: { "2025R1.json": file } })["/tools/bills/2025/hb-1/"];
    assert.match(p.body, /&#60;b&#62;Schools&#60;\/b&#62; &#38; more\./);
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
  const quote = { person: "Pat Lee", date: "2026-04", quote: "Good.", context: "On the bill", cite: "" };
  const position = { actor: "A group", date: "2025-02", stance: "For it", source: "", about: "a-proposal" };
  const ctx = {
    billStatus: {
      "2025R1.json": { session: "2025R1", refreshed: "2025-12-25", bills: [rich, bill({ bill: "SB20" })] },
    },
    quotes: [
      { ...quote, bills: ["2025R1-HB1"] },
      { ...quote, quote: "About another year's HB 1.", context: "On HB 1", date: "2025-03" },
    ],
    proposals: [{ id: "a-proposal", bill: "2025R1-HB1" }],
    positions: [position, { ...position, stance: "On something else", about: "other" }],
  };
  const pages = build(ctx);
  const { body } = pages["/tools/bills/2025/hb-1/"];
  const text = body.replace(/<[^>]+>/g, "");
  it("names chief sponsors, then the others", () =>
    assert.match(text, /Chief sponsors: Rep\. RuizAlso sponsored by: Sen\. D\.B\. Smith/));
  it("lists a committee's votes as Yes, No, then the rest", () =>
    assert.match(text, /Yes \(2\): Rep\. Ruiz, Rep\. WrightNo \(1\): Rep\. DobsonExcused \(1\): Rep\. Cate/));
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
    const list = pages["/tools/bills/"].body;
    assert.deepEqual(
      [...list.matchAll(/data-filter="(\w+)"/g)].map((m) => m[1]),
      ["house", "senate"],
    );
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

describe("bill pages: the path's cards", () => {
  const file = { ...base.billStatus["2027R1.json"], bills: [] };
  const read = (...statuses) => {
    file.bills = statuses.map((status, i) => bill({ bill: `HB${i}`, status, history: [] }));
    const { body } = build({ billStatus: { "2027R1.json": file } })["/tools/bills/"];
    return {
      body,
      totals: [...body.matchAll(/<span class="bill-total">(.*?)<\/span>/g)].map((m) => m[1]),
      links: [...body.matchAll(/<a href="#([\w-]+)"><span class="bill-dot">/g)].map((m) => m[1]),
    };
  };
  it("counts each card's bills and links only the steps that have any, each to its group", () => {
    const { body, totals, links } = read("hearing", "hearing", "past-deadline", "law", "stopped");
    assert.deepEqual(totals, ["3 bills", "0 bills", "2 bills"]);
    assert.deepEqual(links, ["first-hearing", "first-deadline", "final-law", "final-stopped"]);
    for (const id of links) assert.match(body, new RegExp(`<section [^>]*id="${id}"`));
  });
  it("has no Stopped or Past the deadline step once the session is over", () => {
    const { body, links } = read("law", "stopped");
    assert.deepEqual(links, ["first-hearing", "final-law"]);
    assert.doesNotMatch(body, /Past the deadline|Stopped<\/span>/);
  });
});
