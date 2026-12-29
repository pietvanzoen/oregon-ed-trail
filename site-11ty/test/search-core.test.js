// The search page's functional core (#486, #487): kinds, filters, counts, the status sentence and each result
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computePage,
  countByKind,
  formatStatus,
  getKind,
  getPageKind,
  KINDS,
  renderResult,
  toKnownKind,
} from "../src/assets/search-core.js";

const doc = (kind, extra = {}) => ({
  filters: kind ? { kind: [kind] } : {},
  meta: { title: "T" },
  excerpt: "",
  url: "/x/",
  ...extra,
});

describe("KINDS and pageKind", () => {
  it("lists the kinds with their pill labels", () =>
    assert.deepEqual(
      KINDS.map(([k, label]) => `${k}:${label}`),
      ["Guide:Guides", "Topic:Topics", "Person:People", "Committee:Committees", "Term:Terms", "Bill:Bills"],
    ));
  it("names a page's kind from its id", () => {
    assert.equal(getPageKind("guide:start"), "Guide");
    assert.equal(getPageKind("topic:qem"), "Topic");
    assert.equal(getPageKind("person:kotek"), "Person");
    assert.equal(getPageKind("glossary:adm"), "Term");
    assert.equal(getPageKind("bill:2025R1-HB2953"), "Bill");
  });
  it("gives lists and one-off pages no kind", () => {
    assert.equal(getPageKind("glossary"), "");
    assert.equal(getPageKind("quotes"), "");
    assert.equal(getPageKind("visual:sankey"), "");
  });
});

describe("toKnownKind", () => {
  const kinds = ["", "Guide", "Topic"];
  it("keeps a kind that has a filter", () => assert.equal(toKnownKind("Topic", kinds), "Topic"));
  it("drops an unknown kind, so the search runs over all kinds", () => assert.equal(toKnownKind("Foo", kinds), ""));
  it("keeps all kinds (the All pill)", () => assert.equal(toKnownKind("", kinds), ""));
  it("treats a missing kind as all", () => assert.equal(toKnownKind(null, kinds), ""));
});

describe("getKind and countByKind", () => {
  it("reads a result's kind, or none", () => {
    assert.equal(getKind(doc("Term")), "Term");
    assert.equal(getKind(doc("")), "");
  });
  it("counts each pill's results from Pagefind's own counts; All counts every one", () =>
    assert.deepEqual(countByKind(4, { Topic: 2, Term: 1 }, ["", "Guide", "Topic", "Term"]), {
      "": 4,
      Guide: 0,
      Topic: 2,
      Term: 1,
    }));
});

describe("computePage", () => {
  it("takes 20 results at a time and says whether more are left", () => {
    assert.deepEqual(computePage(0, 0), { end: 0, hasMore: false });
    assert.deepEqual(computePage(20, 0), { end: 20, hasMore: false });
    assert.deepEqual(computePage(21, 0), { end: 20, hasMore: true });
    assert.deepEqual(computePage(21, 20), { end: 21, hasMore: false });
  });
});

describe("formatStatus", () => {
  it("counts one result", () => assert.equal(formatStatus(1, "esf", ""), '1 result for "esf"'));
  it("counts several", () => assert.equal(formatStatus(3, "esf", ""), '3 results for "esf"'));
  it("counts none", () => assert.equal(formatStatus(0, "esf", ""), '0 results for "esf"'));
  it("names the filter in lower case", () =>
    assert.equal(formatStatus(2, "qem", "Topics"), '2 results for "qem" in topics'));
});

describe("renderResult", () => {
  it("shows the kind, the linked title and the page's own line, escaped", () =>
    assert.equal(
      renderResult(doc("Person", { meta: { title: "A & B", line: "Governor <2023>" } }), "/people/a/"),
      '<li class="box result"><p class="result-kind"><svg class="i" aria-hidden="true" focusable="false"><use href="#i-person"/></svg>Person</p>' +
        '<h2><a href="/people/a/">A &#38; B</a></h2><p class="result-line muted">Governor &#60;2023&#62;</p></li>',
    ));
  it("falls back to Pagefind's excerpt, keeping only its marks", () =>
    assert.equal(
      renderResult(doc("Term", { excerpt: '<b>the</b> <mark>fund</mark> <a href="x">x</a>' }), "u"),
      '<li class="box result"><p class="result-kind"><svg class="i" aria-hidden="true" focusable="false"><use href="#i-term"/></svg>Term</p>' +
        '<h2><a href="u">T</a></h2><p class="result-line">the <mark>fund</mark> x</p></li>',
    ));
  it("calls a result with no kind a page, with the topic icon", () =>
    assert.match(renderResult(doc(""), "u"), /<use href="#i-topic"\/><\/svg>Page<\/p>/));
});
