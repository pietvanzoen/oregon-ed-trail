// The page frame (layout.js) and its link-preview card (og-layout.js), on small fixtures with hand-worked values.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderLayout } from "../src/_includes/layout.js";
import { computeTitleSize, formatAddress, toCardPath } from "../src/_includes/og-layout.js";

describe("link-preview card", () => {
  it("names one PNG per page under /og/", () => {
    assert.equal(toCardPath("/"), "/og/index.png");
    assert.equal(toCardPath("/topics/formula/"), "/og/topics/formula.png");
  });
  it("shows the page's address without the scheme or trailing slash", () => {
    assert.equal(formatAddress("/"), "oregonedtrail.org");
    assert.equal(formatAddress("/topics/formula/"), "oregonedtrail.org/topics/formula");
  });
  it("shrinks a title past 50 characters, and again past 90", () => {
    assert.equal(computeTitleSize("x".repeat(50)), 64);
    assert.equal(computeTitleSize("x".repeat(51)), 54);
    assert.equal(computeTitleSize("x".repeat(90)), 54);
    assert.equal(computeTitleSize("x".repeat(91)), 46);
  });
});

const page = (o) => renderLayout({ url: "/topics/a/", title: "A", body: "", cards: {}, menu: [], ...o });

describe("renderLayout", () => {
  it("only the home title carries the domain", () => {
    assert.match(page({ url: "/" }), /<title>OregonEdTrail\.org: following/);
    assert.match(page({ seo: "A long" }), /<title>A long · Oregon Ed Trail<\/title>/);
  });
  it("an indexable page names its card; a noindex page has no og:image and a small card", () => {
    const html = page({});
    assert.ok(html.includes('<meta property="og:image" content="https://oregonedtrail.org/og/topics/a.png">'));
    assert.ok(html.includes('<meta property="og:image:alt" content="Oregon Ed Trail: A">'));
    const hidden = page({ noindex: true });
    assert.ok(hidden.includes('<meta name="robots" content="noindex">'));
    assert.ok(!hidden.includes("og:image"));
    assert.ok(hidden.includes('<meta name="twitter:card" content="summary">'));
  });
  it("escapes < in the cards JSON so a </script> in a card can't end the script", () => {
    const html = page({ cards: { x: "</script><b>" } });
    assert.ok(html.includes('{"x":"\\u003c/script>\\u003cb>"}'));
    assert.ok(!html.includes("</script><b>"));
  });
  it("links About this page to the feedback form with the page's address, except on the form's own page", () => {
    assert.ok(page({ meta: "<p>m</p>" }).includes('<a href="/feedback/?page=/topics/a/">Tell us</a>'));
    assert.ok(!page({ url: "/feedback/", meta: "<p>m</p>" }).includes("/feedback/?page="));
  });
  const copy = (id) =>
    `<button type="button" class="h-link" id="${id}-copy" aria-label="Copy link to section:" aria-labelledby="${id}-copy ${id}-text"><svg class="i" aria-hidden="true" focusable="false"><use href="#i-link"/></svg></button>`;
  it("links each section heading of the article to itself, with a copy button its name leaves out", () => {
    const html = page({
      body: '<h2 id="a-b"><svg></svg>A <em>b</em></h2><h3 class="x" id="c">C</h3>',
      aside: '<h2 id="otp">On this page</h2>',
    });
    assert.ok(
      html.includes(
        `<h2 id="a-b" aria-labelledby="a-b-text"><a class="h-text" id="a-b-text" href="#a-b"><svg></svg>A <em>b</em></a>${copy("a-b")}</h2>`,
      ),
    );
    assert.ok(
      html.includes(
        `<h3 class="x" id="c" aria-labelledby="c-text"><a class="h-text" id="c-text" href="#c">C</a>${copy("c")}</h3>`,
      ),
    );
    assert.ok(html.includes('<h2 id="otp">On this page</h2>'));
  });
  it("a heading with its own link keeps it and gets only the copy button", () => {
    assert.ok(
      page({ body: '<h2 id="b">On <a href="/b/">B</a></h2>' }).includes(
        `<h2 id="b" aria-labelledby="b-text"><span class="h-text" id="b-text">On <a href="/b/">B</a></span>${copy("b")}</h2>`,
      ),
    );
  });
  it("names a section by its heading's text; a name from elsewhere stays", () => {
    const html = page({
      body: '<section aria-labelledby="a"><h2 id="a">A</h2></section><table aria-labelledby="t"><caption id="t">T</caption></table>',
    });
    assert.ok(html.includes('<section aria-labelledby="a-text"><h2 id="a"'));
    assert.ok(html.includes('<table aria-labelledby="t">'));
  });
  it("leaves a heading with no id, and an h4, as they are", () => {
    const body = '<h2>A</h2><h4 id="d">D</h4>';
    assert.ok(page({ body }).includes(body));
  });
  it("a page in the search index carries its kind and line; a module script loads as a module", () => {
    assert.ok(page({ search: { kind: "topic", line: "L" } }).includes('data-pagefind-filter="kind:topic"'));
    assert.ok(!page({}).includes("data-pagefind-body"));
    assert.ok(page({ module: "search" }).includes('<script type="module" src="/assets/search.js"></script>'));
  });
});
