// Bill names in text (src/_includes/archive/bill-mentions.js), and how a page links them (page.js, finish.js)
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findBillId, parseBillMentions } from "../src/_includes/archive/bill-mentions.js";
import { updatePages } from "../src/_includes/archive/finish.js";
import { Page } from "../src/_includes/archive/page.js";

// "SB141 2025" for each name found
const names = (text, after) =>
  parseBillMentions(text, after)
    .filter((p) => p.bill)
    .map((p) => `${p.bill} ${p.year}`.trim());

describe("bill names in text", () => {
  it("reads the short and long forms, across a line break too", () =>
    assert.deepEqual(names("SB 141, HB 2953, Senate Bill 849 and House\nBill 3444"), [
      "SB141",
      "HB2953",
      "SB849",
      "HB3444",
    ]));
  it("reads the year after the number", () => {
    assert.deepEqual(names("Senate Bill 141 (2025) and HB 2767 of 2023"), ["SB141 2025", "HB2767 2023"]);
    assert.deepEqual(names("HB 3221 (2023, chapter 537)"), ["HB3221 2023"]);
    assert.deepEqual(names("House Bill 4117 (Oregon Laws 2018, chapter 33)"), ["HB4117 2018"]);
    assert.deepEqual(names("Senate Bill 141 B (2025 act)"), ["SB141 2025"]);
    assert.deepEqual(names("Senate Bill 1555", " (2026) stopped"), ["SB1555 2026"]);
  });
  it("doesn't take a budget period or a year elsewhere in the sentence for the bill's year", () =>
    assert.deepEqual(names("SB 5516 (2025-27 budget), and SB 141 passed in 2025"), ["SB5516", "SB141"]));
  it("leaves other words alone and keeps the text whole", () => {
    assert.deepEqual(names("House 12, HB2953, XSB 12, SB 12-A, Bill 12, SB 12345"), []);
    const text = "Both SB 1 (2025) and HB 2.";
    assert.equal(
      parseBillMentions(text)
        .map((p) => p.text)
        .join(""),
      text,
    );
  });
});

const billIds = { SB141: { 2025: "bill:2025R1-SB141", 2027: "bill:2027R1-SB141" } };
describe("which session's bill a name means", () => {
  const id = (year, pageYears) => findBillId(billIds, { bill: "SB141", year }, pageYears);
  it("is the year after the name", () => assert.equal(id("2027", ["2025", "2027"]), "bill:2027R1-SB141"));
  it("is the page's only year for the bill when the name has none", () =>
    assert.equal(id("", ["2025"]), "bill:2025R1-SB141"));
  it("is nothing without a year, with two, or in a session with no pages here", () =>
    assert.deepEqual(
      [id("", []), id("", ["2025", "2027"]), id("2023", []), id("", ["2023"])],
      Array(4).fill(undefined),
    ));
});

describe("a page's bill links", () => {
  const entity = (year) => ({ title: `SB 141 (${year})`, url: `/tools/bills/${year}/sb-141/`, lines: [] });
  const ctx = {
    entities: {
      "bill:2025R1-SB141": entity(2025),
      "bill:2027R1-SB141": entity(2027),
      "term:SB": { term: "SB", full: "Senate Bill", url: "/glossary/sb/" },
    },
    billIds,
    termRes: [],
    FILE_ENTITY: {},
    topicOrder: [],
    visuals: {},
    start: "",
    gitDate: () => "",
  };
  const build = (body, summary = "", id = "numbers") => {
    const p = new Page(ctx, id, "/numbers/", "Numbers");
    p.summaryHtml = p.render(summary, "f.md");
    p.body = p.render(body, "f.md");
    const visuals = Object.assign(new Page(ctx, "visuals", "/visuals/", "Charts"), { body: "", sourceFile: "f.md" });
    p.sourceFile = "f.md";
    updatePages(ctx, [p, visuals]);
    return p;
  };
  const LINK = '<a href="/tools/bills/2025/sb-141/" data-card="bill:2025R1-SB141">Senate Bill 141</a>';

  it("links the first mention, with its card, and leaves the rest as text", () => {
    const p = build("Senate Bill 141 (2025) passed. Senate Bill 141 is law.");
    assert.equal(p.html.trim(), `<p>${LINK} (2025) passed. Senate Bill 141 is law.</p>`);
    assert.equal(p.cards["bill:2025R1-SB141"].title, "SB 141 (2025)");
    assert.ok(p.refs.has("bill:2025R1-SB141"));
  });
  it("dates a mention from a later one, in another part of the page or in a heading or bold", () => {
    assert.ok(build("Senate Bill 141 (2025).", "Senate Bill 141.").summaryHtml.includes(LINK));
    assert.ok(build("Senate Bill 141.\n\n### SB 141 (2025)").html.includes(LINK));
    assert.ok(build("**Senate Bill 141** (2025)").html.includes(`<strong>${LINK}</strong> (2025)`));
  });
  it("links only the dated mentions when a page dates the bill to two sessions", () => {
    const { html } = build("Senate Bill 141, then Senate Bill 141 (2025) and SB 141 (2027).");
    assert.equal(html.match(/data-card="bill:/g).length, 2);
    assert.match(html, /^<p>Senate Bill 141, then <a/);
  });
  it("leaves an undated bill as text, and one from a session with no pages here to the glossary", () => {
    assert.equal(build("Senate Bill 141 passed.").html.trim(), "<p>Senate Bill 141 passed.</p>");
    assert.match(
      build("Senate Bill 141 (2023)").html,
      /<a class="gl" href="\/glossary\/sb\/"[^>]*>Senate Bill<\/a> 141/,
    );
  });
  it("doesn't link a bill's own page to itself", () =>
    assert.ok(!build("Senate Bill 141 (2025)", "", "bill:2025R1-SB141").html.includes("<a")));
});
