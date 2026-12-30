// The bills on topic and people pages: which ones, in what order, and what each row says (bills.js, pages/topics.js,
// pages/people.js), on a small made-up archive
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTrackedBills, filterSponsoredBills } from "../src/_includes/archive/bills.js";
import { renderCommitteeBills } from "../src/_includes/archive/pages/committees.js";
import { renderSponsoredBills } from "../src/_includes/archive/pages/people.js";
import { buildTopicPages, filterTopicBills, renderTopicBills } from "../src/_includes/archive/pages/topics.js";

const people = [
  { id: "ruiz", seats: [{ session: "2025R1", label: "Rep Ruiz" }] },
  { id: "smithd", seats: [{ session: "2025R1", label: "Sen Smith DB" }] },
];
const bill = (id, date, b) => ({
  bill: id,
  catch_line: "Studies schools.",
  status: "stopped",
  chamber: "H",
  committee: "House Committee on Education",
  subcommittee: null,
  steps: { committee: null, first_chamber: null, second_chamber: null, governor: null },
  last_action: { date, chamber: "H", text: "In committee upon adjournment." },
  history: [],
  sponsors: { chief: [], regular: [] },
  committee_votes: [],
  ...b,
});
const vote = (votes) => ({ committee: "House Committee on Education", date: "2025-02-19", votes });
const billStatus = {
  "2025R1.json": {
    session: "2025R1",
    bills: [
      bill("HB1", "2025-06-27", {
        sponsors: { chief: ["Rep Ruiz"], regular: ["Sen Smith DB"] },
        committee_votes: [vote({ Aye: ["Rep Ruiz"], Nay: ["Rep Wright"] }), vote({ Excused: ["Rep Ruiz"] })],
      }),
      bill("HB2", "2025-06-28", { committee_votes: [vote({ Nay: ["Rep Ruiz"] })] }),
      bill("HB3", "2025-01-10", {
        sponsors: { chief: [], regular: ["Rep Ruiz"] },
        catch_line: "Raises the State School Fund.",
      }),
    ],
  },
  "2026R1.json": {
    session: "2026R1",
    bills: [bill("HB1", "2026-03-06", { sponsors: { chief: ["Rep Smith G"], regular: [] } })],
  },
};
const rows = [
  { id: "2025R1-HB1", mechanisms: "" },
  { id: "2025R1-HB2", mechanisms: "ssf;esf" },
  { id: "2026R1-HB1", mechanisms: "ssf" },
  { id: "2024R1-HB9", mechanisms: "ssf" },
];
const tracked = buildTrackedBills(billStatus, rows);
const ids = (list) => list.map((t) => t.id);
const ctx = { people, tracked, bills: rows, mechanisms: [{ id: "ssf", name: "School fund" }], stages: [], texts: {} };

it("puts every session's bills in one list, latest action first", () => {
  assert.deepEqual(ids(tracked), ["2026R1-HB1", "2025R1-HB2", "2025R1-HB1", "2025R1-HB3"]);
  assert.ok(tracked.every((t) => t.b.funding));
});

it("drops a meeting that has passed", () => {
  const status = [
    { session: "2027R1", bills: [{ ...bill("HB1", "2027-02-01"), next_meeting: { date: "2027-02-03T08:00" } }] },
  ];
  const meeting = (today) => buildTrackedBills(status, [], today)[0].b.next_meeting;
  assert.equal(meeting("2027-02-03").date, "2027-02-03T08:00");
  assert.equal(meeting("2027-02-05"), null);
});

describe("a topic's bills", () => {
  it("are the tracked bills on its mechanisms", () => {
    assert.deepEqual(ids(filterTopicBills(ctx, ["ssf"])), ["2026R1-HB1", "2025R1-HB2"]); // HB 9's session isn't tracked
    assert.deepEqual(ids(filterTopicBills(ctx, ["esf"])), ["2025R1-HB2"]);
    assert.deepEqual(filterTopicBills(ctx, []), []);
  });
  const build = (mechanisms) => {
    const topic = {
      title: "T",
      url: "/topics/t/",
      text: "# T\n\n## Analysis\n\nHouse Bill 2 (2025).\n\n## What the sources say\n\nB\n",
      mechanisms,
    };
    const pages = [];
    const all = { topicFiles: ["t.md"], positions: [], proposals: [], entities: { "topic:t": topic }, visuals: {} };
    const links = { billIds: { HB2: { 2025: "bill:2025R1-HB2" } }, termRes: [], FILE_ENTITY: {} };
    buildTopicPages({ ...ctx, ...all, ...links }, pages);
    return pages[0].body;
  };
  it("sit in a card before What the sources say, each with its year, steps and last action", () => {
    const body = build(["ssf"]);
    const card = body.slice(body.indexOf("<h2>Bills"), body.indexOf("<h2>What the sources say"));
    assert.match(card, /href="\/bills\/2026\/hb-1\/">HB 1 \(2026\)<\/a>.*href="\/bills\/2025\/hb-2\/">HB 2 \(2025\)/);
    assert.match(card, /Last action March 6, 2026: In committee upon adjournment\./);
    assert.equal(card.match(/class="bill-track"/g).length, 2);
  });
  it("show the first ten, the rest behind See more", () => {
    const [row] = filterTopicBills(ctx, ["ssf"]);
    const list = (n) => Array.from({ length: n }, (_, i) => ({ ...row, b: { ...row.b, bill: `HB${i + 1}` } }));
    const names = (html) => [...html.matchAll(/>HB (\d+) \(2026\)</g)].map((m) => Number(m[1]));
    const [shown, more] = renderTopicBills(ctx, list(12)).split(
      '<details class="read-more"><summary>See 2 more bills</summary>',
    );
    assert.deepEqual(
      [names(shown), names(more)],
      [
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        [11, 12],
      ],
    );
    assert.ok(!renderTopicBills(ctx, list(10)).includes("<details"));
  });
  it("don't take the first mention's link from the text", () => assert.match(build(["ssf"]), /<a data-bill="HB2"/));
  it("get no card on a page without mechanisms", () => assert.ok(!build([]).includes("<h2>Bills")));
});

describe("a legislator's bills", () => {
  const list = (id) =>
    filterSponsoredBills(
      tracked,
      people.find((p) => p.id === id),
    );
  it("are the ones they sponsored, with how they voted in committee", () => {
    assert.deepEqual(
      list("ruiz").map((t) => [t.id, t.role, t.votes]),
      [
        [
          "2025R1-HB1",
          "Chief sponsor",
          [
            "Voted yes in the House Committee on Education, Feb. 19, 2025",
            "Excused from the vote in the House Committee on Education, Feb. 19, 2025",
          ],
        ],
        ["2025R1-HB3", "Sponsor", []],
      ],
    );
    assert.deepEqual(ids(list("smithd")), ["2025R1-HB1"]); // not Rep. G. Smith's
  });
  const html = (funding) =>
    renderSponsoredBills(
      { ...ctx, tracked: tracked.map((t) => ({ ...t, b: { ...t.b, funding: funding.includes(t.id) } })) },
      people[0],
    );
  it("show school funding bills first and the rest behind Show all", () => {
    const [shown, rest] = html(["2025R1-HB3"]).split("<details");
    assert.match(shown, /2 of the education bills.*from the 2025 session\. School funding bills come first\./);
    assert.ok(shown.includes("hb-3/") && !shown.includes("hb-1/"));
    assert.match(rest, /<summary>Show all 2: the other 1<\/summary>.*hb-1\//);
  });
  it("say so when none is a school funding bill, and skip Show all when every one is", () => {
    assert.match(html([]), /None is marked as a school funding bill\..*<summary>Show all 2<\/summary>/);
    assert.ok(!html(["2025R1-HB1", "2025R1-HB3"]).includes("<details"));
  });
  it("get a search above them past ten bills", () => {
    const [t] = list("ruiz");
    const build = (n) =>
      renderSponsoredBills(
        { ...ctx, tracked: Array.from({ length: n }, (_, i) => ({ ...t, b: { ...t.b, bill: `HB${i + 1}` } })) },
        people[0],
      );
    assert.ok(!build(10).includes("Find a bill"));
    assert.match(build(11), /Find a bill.*such as 1".*class="bill-row"/); // its example is on the page
  });
  it("get no section when there are none", () =>
    assert.equal(renderSponsoredBills({ ...ctx, tracked: [] }, people[0]), ""));
});

describe("a committee's bills", () => {
  it("get a search above them past ten bills", () => {
    const [t] = tracked;
    const history = [{ date: "2025-01-17", chamber: "H", text: "Referred to Education." }];
    const build = (n) =>
      renderCommitteeBills(
        {
          ...ctx,
          tracked: Array.from({ length: n }, (_, i) => ({ ...t, b: { ...t.b, bill: `HB${i + 1}`, history } })),
        },
        "HED",
      );
    assert.match(build(10), /10 of the bills/);
    assert.ok(!build(10).includes("Find a bill"));
    assert.match(build(11), /Find a bill.*class="bill-row"/);
  });
});
