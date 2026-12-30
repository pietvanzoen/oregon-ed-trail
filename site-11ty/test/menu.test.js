// The header menu (menu.js): its groups from the guides, tools and topics, and which entry is marked as current.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMenu, renderMenu } from "../src/_includes/menu.js";

const ctx = {
  guideFiles: ["b.md", "a.md"],
  entities: {
    "guide:a": { title: "Guide A", url: "/guides/a/", menu: "About A." },
    "guide:b": { title: "B & C", url: "/guides/b/", menu: "About B." },
  },
  starts: [
    { name: "The budget", url: "/topics/budget/", text: "What comes next" },
    { name: "How much", url: "/topics/need/", text: "What schools need" },
    { name: "How it's shared", url: "/topics/sharing/", text: "The formula" },
    { name: "What it buys", url: "/topics/outcomes/", text: "Results" },
  ],
};
const menu = buildMenu(ctx);
const html = (url) => renderMenu(menu, url);
// the opening tags of the entries marked as current
const current = (url) => html(url).match(/<(?:a|button)[^>]*aria-current[^>]*>/g) ?? [];

describe("buildMenu", () => {
  it("lists every guide in file order, then the tools and the home page cards' pages", () => {
    const [guides, tools, topics] = menu;
    assert.deepEqual(
      guides.items.map((x) => x.url),
      ["/guides/b/", "/guides/a/"],
    );
    assert.deepEqual(
      tools.items.map((x) => x.url),
      ["/bills/", "/timeline/", "/tools/formula-calculator/"],
    );
    assert.deepEqual(
      topics.items.map((x) => x.url),
      ["/topics/budget/", "/topics/need/", "/topics/sharing/", "/topics/outcomes/"],
    );
  });
  it("names and describes a topic in its card's words", () =>
    assert.deepEqual(
      menu[2].items.map((x) => `${x.title}: ${x.text}`),
      [
        "The budget: What comes next.",
        "How much: What schools need.",
        "How it's shared: The formula.",
        "What it buys: Results.",
      ],
    ));
  it("gives each group its own icon", () =>
    assert.deepEqual(
      menu.map((x) => x.icon),
      ["guide", "tool", "topic"],
    ));
  it("says in a line what each group holds", () =>
    assert.deepEqual(
      menu.map((x) => x.lede),
      ["Learn how it works, step by step.", "Follow what's changing.", "Understand each part in depth."],
    ));
  it("throws on a guide with no menu line, naming the file", () => {
    const entities = { ...ctx.entities, "guide:a": { title: "Guide A", url: "/guides/a/", menu: "" } };
    assert.throws(() => buildMenu({ ...ctx, entities }), /guides\/a\.md.*menu/);
  });
});

describe("renderMenu", () => {
  it("escapes titles", () => assert.ok(html("/").includes("B &#38; C")));
  it("ties each button to its panel, closed", () => {
    const buttons = html("/").match(/<button[^>]*>/g);
    assert.equal(buttons.length, 3);
    for (const b of buttons) {
      assert.ok(b.includes('aria-expanded="false"'), b);
      assert.ok(html("/").includes(`id="${b.match(/aria-controls="([^"]+)"/)[1]}"`), b);
    }
  });
  it("marks nothing on the home page or a page outside the menu", () => {
    assert.deepEqual(current("/"), []);
    assert.deepEqual(current("/glossary/adm/"), []);
    assert.deepEqual(current(undefined), []); // the 404 page has no address
  });
  it("marks a page's section, and the page itself in the list", () => {
    const marks = current("/guides/a/");
    assert.equal(marks.length, 3); // the button, the phone heading, the guide
    assert.equal(marks.filter((x) => x.includes('aria-current="page"')).length, 1);
    assert.ok(marks.find((x) => x.includes('aria-current="page"')).includes("/guides/a/"));
  });
  it("counts the timeline as a tool and a person's or committee's page as Who decides", () => {
    assert.ok(current("/timeline/").some((x) => x.includes("menu-tools")));
    assert.ok(current("/people/kotek/").every((x) => x.includes("/people/")));
    assert.equal(current("/people/kotek/").length, 1);
    assert.deepEqual(current("/committees/ways-and-means/"), current("/people/kotek/"));
  });
  it("marks a page under a tool as in Tools, without calling the tool the current page", () => {
    const marks = current("/bills/2025/");
    assert.equal(marks.length, 2);
    assert.ok(marks.every((x) => x.includes('aria-current="true"')));
  });
  it("marks a list page's own links as the page", () => {
    // the button only shows the section; the heading and "All topics" link to the page
    assert.equal(current("/topics/").filter((x) => x.includes('aria-current="page"')).length, 2);
  });
});
