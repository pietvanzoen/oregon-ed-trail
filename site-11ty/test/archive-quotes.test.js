// The lists of quotes (src/_includes/archive/pages/quotes.js), on small fixtures.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Page } from "../src/_includes/archive/page.js";
import { filterTopicQuotes, getSpeaker, renderQuotes } from "../src/_includes/archive/pages/quotes.js";

const said = (quote, date, more) => ({ person: "jo", date, quote, context: "At a forum", cite: "", ...more });
const ctx = {
  FILE_ENTITY: {},
  termRes: [],
  billIds: {},
  srcInfo: {},
  news: {},
  people: [{ id: "jo", name: "Jo Doe" }],
  committees: [{ code: "JPEA", short: "The Committee", url: "/committees/c/" }],
  entities: {
    "person:jo": { title: "Sen. Jo Doe", url: "/people/jo/", lines: [] },
    "committee:JPEA": { title: "The Committee", url: "/committees/c/", lines: [] },
  },
};
const render = (quotes, options) => renderQuotes(new Page(ctx, "x", "/x/", "X"), quotes, options);
const words = (html) => [...html.matchAll(/“(.*?)”/g)].map((m) => m[1]);

describe("quotes", () => {
  it("lists the newest first, and the later row first on one day", () =>
    assert.deepEqual(
      words(render([said("a", "2025-03-01"), said("b", "2026-12-01"), said("c", "2026-12-01"), said("d", "2026-10")])),
      ["c", "b", "d", "a"],
    ));
  it("shows three and puts the rest behind Show all", () => {
    const five = ["1", "2", "3", "4", "5"].map((n) => said(n, `2026-0${n}-01`));
    const [shown, rest] = render(five).split("<details");
    assert.deepEqual(words(shown), ["5", "4", "3"]);
    assert.deepEqual(words(rest), ["2", "1"]);
    assert.ok(rest.includes("<summary>Show all 5: the other 2</summary>"), rest);
    assert.ok(!render(five.slice(0, 3)).includes("<details"));
  });
  it("names and links who said it, except on their own page", () => {
    const text = (html) => html.replace(/<[^>]+>/g, "").trim();
    const named = render([said("a", "2026-05-07")]);
    assert.equal(text(named), "“a”Sen. Jo Doe, May 7, 2026. At a forum");
    assert.match(named, /<a href="\/people\/jo\/" data-card="person:jo">/);
    assert.equal(text(render([said("a", "2026-05-07")], { named: false })), "“a”May 7, 2026. At a forum");
  });
  it("doesn't read a date that is only a year as a numbered list", () => {
    const html = render([said("a", "2026")], { named: false });
    assert.ok(html.includes('<p class="who">2026. At a forum'), html);
  });
  it("credits a committee's words to the committee", () =>
    assert.match(render([said("a", "2025-11", { person: "JPEA" })]), /data-card="committee:JPEA">The Committee<\/a>/));
  it("escapes the quote", () => assert.match(render([said("a < b", "2026")]), /“a &#60; b”|“a &lt; b”/));
  it("is empty with no quotes", () => assert.equal(render([]), ""));
  it("finds who said it by id, and stops the build on an unknown one", () => {
    assert.deepEqual(getSpeaker(ctx, "jo"), { ref: "person:jo", name: "Jo Doe", url: "/people/jo/" });
    assert.deepEqual(getSpeaker(ctx, "JPEA"), { ref: "committee:JPEA", name: "The Committee", url: "/committees/c/" });
    assert.throws(() => getSpeaker(ctx, "Jo Doe"), /quotes_all\.jsonl: no person or committee Jo Doe/);
  });
  it("picks a topic's quotes by mechanism", () => {
    const quotes = [said("a", "2026", { mechanisms: ["esf", "rdf"] }), said("b", "2026", { mechanisms: [] })];
    assert.deepEqual(words(render(filterTopicQuotes(quotes, ["rdf"]))), ["a"]);
    assert.deepEqual(filterTopicQuotes(quotes, []), []);
  });
});
