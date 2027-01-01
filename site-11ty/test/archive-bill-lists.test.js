// The bills on topic and people pages: which ones, in what order, and what each row says (bills.js, pages/topics.js,
// pages/people.js), on a small made-up archive
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildStages, buildTrackedBills, filterSponsoredBills, filterVotes } from "../src/_includes/archive/bills.js";
import { renderCommitteeBills } from "../src/_includes/archive/pages/committees.js";
import { renderSponsoredBills, renderVotes } from "../src/_includes/archive/pages/people.js";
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
  floor_votes: [],
  ...b,
});
const vote = (votes) => ({ committee: "House Committee on Education", date: "2025-02-19", votes });
const billFiles = {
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
  { id: "2025R1-HB1", mechanisms: "", school_funding: "yes" },
  { id: "2025R1-HB2", mechanisms: "ssf;esf", school_funding: "yes" },
  { id: "2026R1-HB1", mechanisms: "ssf", school_funding: "no" },
  { id: "2024R1-HB9", mechanisms: "ssf", school_funding: "yes" },
];
const tracked = buildTrackedBills(billFiles, rows);
const ids = (list) => list.map((t) => t.id);
const ctx = {
  people,
  tracked,
  billNotes: rows,
  mechanisms: [{ id: "ssf", name: "School fund" }],
  stages: [],
  texts: {},
};

it("puts every session's bills in one list, latest action first", () => {
  assert.deepEqual(ids(tracked), ["2026R1-HB1", "2025R1-HB2", "2025R1-HB1", "2025R1-HB3"]);
});

it("tags a funding bill with no mechanism State School Fund only when its summary names the fund", () => {
  const getTags = (id) => {
    const html = renderSponsoredBills({ ...ctx, tracked: tracked.filter((t) => t.id === id) }, people[0]);
    return [...html.matchAll(/pos-tag">([^<]+)</g)].map((m) => m[1]);
  };
  assert.deepEqual(getTags("2025R1-HB1"), ["School funding"]);
  assert.deepEqual(getTags("2025R1-HB3"), ["State School Fund"]);
});

it("counts a bill as school funding by our note, or by its summary when it has none", () => {
  const files = [
    {
      session: "2025R1",
      bills: [
        bill("HB1", "2025-01-01"),
        bill("HB2", "2025-01-01"),
        bill("HB3", "2025-01-01", { catch_line: "Raises the State School Fund." }),
        bill("HB4", "2025-01-01"),
      ],
    },
  ];
  const notes = [
    { id: "2025R1-HB1", mechanisms: "ssf", school_funding: "yes" },
    { id: "2025R1-HB2", mechanisms: "ssf", school_funding: "no" },
  ];
  assert.deepEqual(
    buildTrackedBills(files, notes).map((t) => [t.b.bill, t.b.funding]),
    [
      ["HB1", true],
      ["HB2", false],
      ["HB3", true],
      ["HB4", false],
    ],
  );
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
    all.quotes = [
      { person: "jo", date: "2025", quote: "On it", context: "On HB 2 (2025)", cite: "", mechanisms: ["ssf"] },
      { person: "jo", date: "2025", quote: "Off it", context: "Elsewhere", cite: "", mechanisms: ["esf"] },
    ];
    all.people = [{ id: "jo", name: "Jo Doe" }];
    all.entities["person:jo"] = { title: "Jo Doe", url: "/people/jo/", lines: [] };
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
  it("follow the quotes on its mechanisms, in a card of their own", () => {
    const body = build(["ssf"]);
    const card = body.slice(body.indexOf("<h2>What they"), body.indexOf("<h2>Bills"));
    assert.match(card, /“On it”/);
    assert.doesNotMatch(body, /Off it/);
  });
  it("get no card on a page without mechanisms", () => assert.doesNotMatch(build([]), /<h2>(Bills|What they)/));
});

describe("a legislator's bills", () => {
  const list = (id) =>
    filterSponsoredBills(
      tracked,
      people.find((p) => p.id === id),
    );
  it("are the ones they sponsored", () => {
    assert.deepEqual(
      list("ruiz").map((t) => [t.id, t.role]),
      [
        ["2025R1-HB1", "Chief sponsor"],
        ["2025R1-HB3", "Sponsor"],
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

describe("a legislator's votes", () => {
  const stages = buildStages([
    { stage: "floor-failed", pattern: "Bill failed\\.$" },
    { stage: "floor-passed", pattern: "^Third reading\\..*Passed\\." },
    { stage: "procedural", pattern: "[Mm]otion" },
  ]);
  const call = (date, text, votes, chamber = "H") => ({ chamber, date, text, votes });
  const PASSED = "Third reading. Carried by Ruiz. Passed.";
  const file = (session, bills) => ({ session, bills });
  const list = buildTrackedBills(
    [
      file("2025R1", [
        bill("HB1", "2025-06-27", {
          history: [
            { chamber: "H", text: PASSED },
            { chamber: "S", text: "Third reading. Carried by Smith DB, Ruiz. Passed." },
          ],
          floor_votes: [
            call("2025-04-01", PASSED, { Aye: ["Rep Ruiz"] }),
            call("2025-06-02", "Third reading. Carried by Smith. Passed.", { Aye: ["Sen Smith DB"] }, "S"),
            call("2025-06-10", "House concurred in Senate amendments and repassed bill.", { Nay: ["Rep Ruiz"] }),
            call("2025-06-11", "House refused to concur in Senate amendments.", { Aye: ["Rep Ruiz"] }),
          ],
        }),
        bill("HB2", "2025-06-28", {
          committee_votes: [vote({ Aye: ["Rep Ruiz"] })],
          floor_votes: [
            call("2025-03-03", "Motion to refer to Ways and Means failed.", { Nay: ["Rep Ruiz"] }),
            call("2025-03-03", "Third reading. Carried by Ruiz. Bill failed.", {
              "Excused for Business": ["Rep Ruiz"],
            }),
          ],
        }),
        bill("HB3", "2025-01-10", {
          floor_votes: [call("2025-02-02", "Motion to withdraw from committee failed.", { Aye: ["Rep Ruiz"] })],
        }),
        bill("HB4", "2025-01-10", {
          catch_line: "Raises the State School Fund.",
          floor_votes: [call("2025-02-01", PASSED, { Aye: ["Rep Ruiz"] })],
        }),
        // voted on in committee only, after HB 1's last vote; it was postponed, not carried
        bill("HB5", "2025-06-28", {
          history: [{ chamber: "H", text: "Carried over to June 12 by Ruiz." }],
          committee_votes: [
            vote({ Aye: ["Rep Wright"], Nay: ["Rep Ruiz"] }),
            { ...vote({ Excused: ["Rep Ruiz"] }), committee: "Joint Committee on Ways and Means", date: "2025-06-20" },
          ],
        }),
      ]),
    ],
    [],
  );
  it("with the full chamber are the last yes or no, even if they missed a later vote, conference reports included", () => {
    const t = list.find((x) => x.b.bill === "HB1");
    const last = (...calls) =>
      filterVotes([{ ...t, b: { ...t.b, floor_votes: calls } }], people[0], stages).map((x) => x.floor.kind);
    const first = call("2025-04-01", PASSED, { Nay: ["Rep Ruiz"] });
    const again = (votes) =>
      call("2025-06-10", "House concurred in Senate amendments and repassed bill. Ayes, 40.", votes);
    assert.deepEqual(last(first, again({ Excused: ["Rep Ruiz"] })), ["Nay"]);
    assert.deepEqual(last(first, again({ Aye: ["Rep Ruiz"] })), ["Aye"]);
    assert.deepEqual(last(again({ Excused: ["Rep Ruiz"] }), again({ Absent: ["Rep Ruiz"] })), ["Absent"]);
    const report = "House adopted Conference Committee Report and repassed bill.";
    assert.deepEqual(last(call("2025-06-16", report, { Aye: ["Rep Ruiz"] })), ["Aye"]);
  });
  const get = (id) =>
    filterVotes(
      list,
      people.find((p) => p.id === id),
      stages,
    );
  const HED = { committee: "House Committee on Education", date: "2025-02-19" };
  it("are one row per bill, in committee and with the full chamber, without motions: school funding, then the newest", () => {
    assert.deepEqual(
      get("ruiz").map((t) => [t.b.bill, t.committee, t.floor]),
      [
        ["HB4", [], { kind: "Aye", chamber: "H", date: "2025-02-01", text: PASSED }],
        [
          "HB5",
          [
            { ...HED, kind: "Nay" },
            { committee: "Joint Committee on Ways and Means", date: "2025-06-20", kind: "Excused" },
          ],
          undefined,
        ],
        [
          "HB1",
          [],
          {
            kind: "Nay",
            chamber: "H",
            date: "2025-06-10",
            text: "House concurred in Senate amendments and repassed bill.",
          },
        ],
        [
          "HB2",
          [{ ...HED, kind: "Aye" }],
          {
            kind: "Excused for Business",
            chamber: "H",
            date: "2025-03-03",
            text: "Third reading. Carried by Ruiz. Bill failed.",
          },
        ],
      ],
    );
  });
  it("mark a bill they carried in their own chamber, with another member or alone", () => {
    const carried = (id) =>
      get(id)
        .filter((t) => t.carried)
        .map((t) => t.b.bill);
    assert.deepEqual(carried("ruiz"), ["HB1"]); // not HB 5, "carried over"
    assert.deepEqual(carried("smithd"), ["HB1"]);
    const [t] = list.filter((x) => x.b.bill === "HB1");
    const senate = { ...t, b: { ...t.b, history: t.b.history.slice(1) } }; // the Senate's Ruiz is someone else
    assert.equal(filterVotes([senate], people[0], stages)[0].carried, false);
  });
  const p = { render: (text) => `<p>${text}</p>` };
  const page = (tracked) => renderVotes({ ...ctx, stages, tracked }, p, people[0]);
  it("show in a table with their counts", () => {
    const html = page(list);
    assert.match(html, /<h2>Votes<\/h2><p>4 of the education bills .* from the 2025 session, came to a vote/);
    assert.match(html, /With the full chamber: 1 yes, 1 no and 1 absent or excused\. They carried 1 of the bills:/);
    const rowOf = (n) => html.split("<tr>").find((r) => r.includes(`>HB ${n} (2025)</a>`));
    // each cell as its words and icons: "[committee]"
    const cells = (n) =>
      [...rowOf(n).matchAll(/<td>(.*?)<\/td>/g)].map((m) =>
        m[1].replace(/<svg.*?#i-(\w+).*?<\/svg>/g, "[$1]").replace(/<[^>]+>/g, ""),
      );
    assert.deepEqual(cells(1), [
      "HB 1 (2025)",
      "Studies schools.",
      "None listed",
      "No [capitol] House, June 10, 2025 Carried this bill",
    ]);
    assert.deepEqual(cells(5).slice(2), [
      "No [committee] Education, Feb. 19, 2025 Excused [committee] Ways and Means, June 20, 2025",
      "None listed",
    ]);
    const badges = (n) => rowOf(n).match(/badge is-\w+/g);
    assert.deepEqual([badges(4), badges(5)], [["badge is-yes"], ["badge is-no", "badge is-away"]]);
    assert.ok(!html.includes("<details"));
  });
  it("leave out what a member has none of", () => {
    const html = page(list.filter((t) => t.b.bill === "HB5"));
    assert.ok(!html.includes("full chamber:") && !html.includes("carried"));
  });
  it("show the first five, the rest behind Show all", () => {
    const [t] = list.filter((x) => x.b.bill === "HB1");
    const many = (n) => Array.from({ length: n }, (_, i) => ({ ...t, b: { ...t.b, bill: `HB${i + 1}` } }));
    const [shown, rest] = page(many(7)).split("<details");
    assert.equal(shown.match(/<tr><td>/g).length, 5);
    assert.match(rest, /<summary>Show all 7: the other 2<\/summary>/);
    assert.equal(rest.match(/<tr><td>/g).length, 2);
    assert.ok(!page(many(5)).includes("<details"));
  });
  it("keep a shortened summary's full text for the search", () => {
    const [t] = list.filter((x) => x.b.bill === "HB1");
    const long = `Studies "schools" ${"and districts ".repeat(10)}charter.`;
    const html = page([{ ...t, b: { ...t.b, catch_line: long } }]);
    assert.ok(html.includes(`data-full="${long.replaceAll('"', "&#34;")}">Studies`));
    assert.ok(html.includes("…</span></td>"));
    assert.ok(!page(list).includes("data-full"));
  });
  it("carry the draft number for the search", () => {
    const [t] = list.filter((x) => x.b.bill === "HB1");
    assert.match(page([{ ...t, b: { ...t.b, lc: 779 } }]), /<td><a href="[^"]*" data-lc="779">HB 1/);
  });
  it("get their own search above them past ten votes", () => {
    const [t] = list.filter((x) => x.b.bill === "HB1");
    const many = (n) => Array.from({ length: n }, (_, i) => ({ ...t, b: { ...t.b, bill: `HB${i + 1}` } }));
    assert.ok(!page(many(10)).includes("Find a vote"));
    const html = page(many(11));
    assert.match(html, /data-rows="\.votes tbody tr".*Find a vote.*such as 1".*<table/); // its example is on the page
    assert.match(html, /<div class="votes"/);
    // a page can also have the bills' search, so the two share no id
    const sponsored = renderSponsoredBills(
      {
        ...ctx,
        tracked: many(11).map((x) => ({ ...x, b: { ...x.b, sponsors: { chief: ["Rep Ruiz"], regular: [] } } })),
      },
      people[0],
    );
    const ids = [...(sponsored + html).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(ids.includes("bill-q") && ids.includes("vote-q"));
    assert.equal(new Set(ids).size, ids.length);
  });
  it("get no section when there are none", () => assert.equal(page([]), ""));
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
