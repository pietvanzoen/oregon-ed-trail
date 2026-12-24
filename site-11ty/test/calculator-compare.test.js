// The summary at the top of "Who gains and loses" (#534): which groupings the formula calculator names and how the
// text reads. Fixtures are buildGroups()-style rows worked by hand; the figures in each expected bullet follow from them.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findComparisons, getCandidates, getComparisons, getShareGroups } from "../src/assets/calculator-results.js";
import { renderComparisons } from "../src/assets/calculator-view.js";
import { LAW_CAP } from "../src/assets/ssf-formula.js";

// a group: [name, districts, get more, get less, percent]; the total takes the percent's sign, the rest don't change
const rows = (list) =>
  list.map(([name, n, up, down, pct, students]) => ({
    name,
    n,
    up,
    down,
    none: n - up - down,
    total: pct * 1000,
    pct,
    ...(students === undefined ? {} : { students }),
  }));
const SIZES = ["Under 250", "250 to 999", "1,000 to 4,999", "5,000 to 19,999", "20,000 or more"];
const LOCALES = ["Rural", "Town", "Suburb", "City"];
// every row of a grouping at one percent, then the named ones changed
const flat = (names, n, over = {}) => rows(names.map((name) => [name, n, 0, 0, over[name] ?? 0]));
const sized = (over) => ({ key: "size", rows: rows(SIZES.map((s) => [s, 10, 5, 5, 0]).map((r) => over[r[0]] ?? r)) });
const located = (over) => ({
  key: "locale",
  rows: rows(LOCALES.map((s) => [s, 10, 5, 5, 0]).map((r) => over[r[0]] ?? r)),
});
const NONE = [
  { key: "size", rows: flat(SIZES, 10) },
  { key: "locale", rows: flat(LOCALES, 10) },
];
const text = (found) => renderComparisons(found);
const list = (...items) =>
  `<p class="calc-compare-lead">Compared with current law:</p><ul class="calc-compare-list">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const bold = (s) => `<strong>${s}</strong>`;
const up = (pct) => `<span class="calc-up">${pct}% more funding in all</span>`;
const down = (pct) => `<span class="calc-down">${pct}% less funding in all</span>`;

describe("findComparisons: the template for each end", () => {
  it("names the groups at both ends, with each one's counts", () => {
    // 20,000 or more (3 districts) is under five, so never an end; its 0.3% lies inside 1.2 to −0.6
    const g = {
      key: "size",
      rows: rows([
        ["Under 250", 10, 8, 2, 1.2],
        ["250 to 999", 20, 10, 10, 0.1],
        ["1,000 to 4,999", 30, 0, 30, -0.6],
        ["5,000 to 19,999", 6, 3, 3, -0.1],
        ["20,000 or more", 3, 3, 0, 0.3],
      ]),
    };
    const f = findComparisons([g, ...NONE.slice(1)], ["size"]);
    assert.equal(f.comparisons.length, 1);
    assert.equal(f.comparisons[0].key, "size");
    assert.equal(f.comparisons[0].high.name, "Under 250");
    assert.equal(f.comparisons[0].low.name, "1,000 to 4,999");
    assert.equal(f.context, undefined);
    assert.equal(
      text(f),
      list(
        `${bold("Under 250 resident students")} (10 districts): ${up("1.2")}. 8 get more, 2 get less.`,
        `${bold("1,000 to 4,999 resident students")} (30 districts): ${down("0.6")}. All 30 get less.`,
      ),
    );
  });
  it("leads with the count when most of an end's districts move against its total, at each end", () => {
    // City: +0.8% in all, but seven of ten get less; Rural: −0.5% in all, but six of eight get more
    const g = {
      key: "locale",
      rows: rows([
        ["City", 10, 3, 7, 0.8],
        ["Suburb", 10, 5, 5, 0.1],
        ["Town", 10, 5, 5, 0],
        ["Rural", 8, 6, 2, -0.5],
      ]),
    };
    const f = findComparisons([g], ["locale"]);
    assert.equal(f.comparisons[0].high.mode, "against");
    assert.equal(f.comparisons[0].low.mode, "against");
    assert.equal(
      text(f),
      list(
        `${bold("City districts")} (10): ${up("0.8")}, but 7 of the 10 get less.`,
        `${bold("Rural districts")} (8): ${down("0.5")}, but 6 of the 8 get more.`,
      ),
    );
  });
  it("says a group that doesn't move changes by less than 0.1%, at either end", () => {
    const low = {
      key: "locale",
      rows: rows([
        ["City", 10, 5, 5, 0.1],
        ["Suburb", 10, 5, 5, 0],
        ["Town", 15, 9, 6, 0.5],
        ["Rural", 40, 10, 25, -0.03],
      ]),
    };
    // still ends keep their counts: Rural has 40 − 10 − 25 = 5 that don't change
    assert.equal(
      text(findComparisons([low], ["locale"])),
      list(
        `${bold("Town districts")} (15): ${up("0.5")}. 9 get more, 6 get less.`,
        `${bold("Rural districts")} (40): less than 0.1% change in all. 10 get more, 25 get less, 5 don't change.`,
      ),
    );
    const high = {
      key: "locale",
      rows: rows([
        ["City", 10, 5, 5, 0.02],
        ["Suburb", 10, 5, 5, 0],
        ["Town", 15, 9, 6, -0.1],
        ["Rural", 40, 5, 30, -0.4],
      ]),
    };
    assert.equal(
      text(findComparisons([high], ["locale"])),
      list(
        `${bold("City districts")} (10): less than 0.1% change in all. 5 get more, 5 get less.`,
        `${bold("Rural districts")} (40): ${down("0.4")}. 5 get more, 30 get less, 5 don't change.`,
      ),
    );
  });
  it("names a share group with its district count, and its share of students when that isn't 24 to 26%", () => {
    const share = (hi, lo) => ({
      key: "poverty",
      rows: rows([
        ["Lowest quarter", 43, 0, 43, -1.04, lo],
        ["Second quarter", 38, 20, 18, 0.1, 0.25],
        ["Third quarter", 34, 20, 14, 0.5, 0.25],
        ["Highest quarter", 82, 68, 11, 1.14, hi],
      ]),
    });
    const highest = bold("Highest share of students in poverty");
    const lowest = bold("Lowest share of students in poverty");
    // Highest: 82 − 68 − 11 = 3 don't change
    const moves = "68 get more, 11 get less, 3 don't change.";
    assert.equal(
      text(findComparisons([share(0.25, 0.25)], ["poverty"])),
      list(
        `${highest} (82 districts): ${up("1.1")}. ${moves}`,
        `${lowest} (43 districts): ${down("1.0")}. All 43 get less.`,
      ),
    );
    assert.equal(
      text(findComparisons([share(0.28, 0.22)], ["poverty"])),
      list(
        `${highest} (82 districts, 28% of students): ${up("1.1")}. ${moves}`,
        `${lowest} (43 districts, 22% of students): ${down("1.0")}. All 43 get less.`,
      ),
    );
  });
  it("labels the other share groupings and ranks, and the suburban group, and escapes a group's name", () => {
    const end = (name) => ({ name, n: 5, up: 5, down: 0, none: 0, pct: 1, students: 0.25, mode: "normal" });
    const found = (key, high, low) => ({ moved: true, comparisons: [{ key, high: end(high), low: end(low) }] });
    assert.ok(
      text(found("el", "Third quarter", "Second quarter")).includes(
        `${bold("Second-highest share of English learners")} (5 districts)`,
      ),
    );
    assert.ok(
      text(found("sped", "Third quarter", "Second quarter")).includes(
        `${bold("Second-lowest share of special education students")} (5 districts)`,
      ),
    );
    assert.ok(text(found("locale", "Suburb", "Town")).includes(`${bold("Suburban districts")} (5)`));
    assert.ok(text(found("size", "<b>", "Under 250")).includes(bold("&#60;b&#62; resident students")));
  });
  it("hides the text when no district moves", () => {
    const f = findComparisons(
      [sized({ "Under 250": ["Under 250", 10, 5, 5, 1], "250 to 999": ["250 to 999", 10, 5, 5, -1] })],
      ["size"],
    );
    assert.ok(text(f).length > 0);
    assert.equal(text({ ...f, moved: false }), "");
  });
});

describe("findComparisons: two comparisons", () => {
  it("lists each comparison's high end then its low end", () => {
    const loc = {
      key: "locale",
      rows: rows([
        ["Rural", 10, 10, 0, 2],
        ["Town", 10, 5, 5, 0],
        ["Suburb", 10, 5, 5, 0],
        ["City", 10, 0, 10, -1],
      ]),
    };
    const pov = {
      key: "poverty",
      rows: rows([
        ["Lowest quarter", 30, 0, 30, -0.5, 0.25],
        ["Highest quarter", 20, 6, 14, 0.5, 0.25],
      ]),
    };
    assert.equal(
      text(findComparisons([loc, pov], ["locale", "poverty"])),
      list(
        `${bold("Rural districts")} (10): ${up("2.0")}. All 10 get more.`,
        `${bold("City districts")} (10): ${down("1.0")}. All 10 get less.`,
        `${bold("Highest share of students in poverty")} (20 districts): ${up("0.5")}, but 14 of the 20 get less.`,
        `${bold("Lowest share of students in poverty")} (30 districts): ${down("0.5")}. All 30 get less.`,
      ),
    );
  });
  it("leaves a zero count out, and says 1 doesn't change", () => {
    const g = {
      key: "locale",
      rows: rows([
        ["Rural", 50, 46, 0, 2],
        ["City", 118, 0, 117, -1],
      ]),
    };
    const out = text(findComparisons([g], ["locale"]));
    assert.ok(out.includes("46 get more, 4 don't change."), out);
    assert.ok(out.includes("117 get less, 1 doesn't change."), out);
  });
});

describe("findComparisons: which groupings qualify", () => {
  const two = (high, low) => [
    ["Rural", 10, 5, 5, high],
    ["Town", 10, 5, 5, 0],
    ["Suburb", 10, 5, 5, 0],
    ["City", 10, 5, 5, low],
  ];
  const keys = (f) => f.comparisons.map((c) => c.key);
  it("needs a spread of 0.2 points and ends pointing opposite ways, or one that doesn't move", () => {
    // 0.1 − (−0.1) = 0.2 qualifies; 0.15 − (−0.04) is under 0.2 points
    assert.deepEqual(keys(findComparisons([{ key: "locale", rows: rows(two(0.1, -0.1)) }], ["locale"])), ["locale"]);
    assert.deepEqual(keys(findComparisons([{ key: "locale", rows: rows(two(0.15, -0.04)) }], ["locale"])), []);
    // same direction, spread 0.3: 0.5 and 0.2 both get more
    const same = rows([
      ["Rural", 10, 5, 5, 0.5],
      ["Town", 10, 5, 5, 0.3],
      ["Suburb", 10, 5, 5, 0.3],
      ["City", 10, 5, 5, 0.2],
    ]);
    assert.deepEqual(keys(findComparisons([{ key: "locale", rows: same }], ["locale"])), []);
    // one end that doesn't move: 0.5 against 0.04
    const still = rows([
      ["Rural", 10, 5, 5, 0.5],
      ["Town", 10, 5, 5, 0.3],
      ["Suburb", 10, 5, 5, 0.3],
      ["City", 10, 5, 5, 0.04],
    ]);
    assert.deepEqual(keys(findComparisons([{ key: "locale", rows: still }], ["locale"])), ["locale"]);
  });
  it("never takes a group of fewer than five districts as an end", () => {
    const g = {
      key: "size",
      rows: rows([
        ["Under 250", 4, 4, 0, 5],
        ["250 to 999", 10, 6, 4, 0.5],
        ["1,000 to 4,999", 10, 4, 6, -0.4],
        ["5,000 to 19,999", 3, 0, 3, -9],
      ]),
    };
    const f = findComparisons([g], ["size"]);
    assert.equal(f.comparisons[0].high.name, "250 to 999");
    assert.equal(f.comparisons[0].low.name, "1,000 to 4,999");
  });
  it("ranks by spread, ties in the order size, locale, poverty, English learners, special education", () => {
    const size = (s) => ({
      key: "size",
      rows: rows([
        ["Under 250", 10, 5, 5, s],
        ["250 to 999", 10, 5, 5, -s],
      ]),
    });
    const loc = (s) => ({
      key: "locale",
      rows: rows([
        ["Rural", 10, 5, 5, s],
        ["City", 10, 5, 5, -s],
      ]),
    });
    const share = (key, s) => ({
      key,
      rows: rows([
        ["Highest quarter", 10, 5, 5, s],
        ["Lowest quarter", 10, 5, 5, -s],
      ]),
    });
    const all = (z, l, p, e) => [size(z), loc(l), share("poverty", p), share("el", e)];
    const cands = ["size", "locale", "poverty", "el"];
    // size 2.0, locale 1.0 (skipped after size), poverty 0.5
    assert.deepEqual(keys(findComparisons(all(1, 0.5, 0.25, 0.1), cands)), ["size", "poverty"]);
    // locale first, so size is skipped for the next one
    assert.deepEqual(keys(findComparisons(all(0.5, 1.5, 0.25, 0.1), cands)), ["locale", "poverty"]);
    // a share grouping first: the next qualifying one of any kind, size here
    assert.deepEqual(keys(findComparisons(all(1, 0.5, 1.5, 0.1), cands)), ["poverty", "size"]);
    // two share groupings
    assert.deepEqual(keys(findComparisons(all(0.5, 0.25, 1, 1.5), cands)), ["el", "poverty"]);
    // size and locale tie: size first, locale skipped, poverty next
    assert.deepEqual(keys(findComparisons(all(1, 1, 0.5, 0.1), cands)), ["size", "poverty"]);
    // poverty ties el: poverty first
    assert.deepEqual(keys(findComparisons(all(0.1, 0.1, 1, 1), cands)), ["poverty", "el"]);
  });
  it("takes at most two comparisons, and only from the candidates", () => {
    const share = (key, s) => ({
      key,
      rows: rows([
        ["Highest quarter", 10, 5, 5, s],
        ["Lowest quarter", 10, 5, 5, -s],
      ]),
    });
    const g = [share("poverty", 3), share("el", 2), share("sped", 1)];
    assert.deepEqual(keys(findComparisons(g, ["poverty", "el", "sped"])), ["poverty", "el"]);
    assert.deepEqual(keys(findComparisons(g, ["el", "sped"])), ["el", "sped"]);
    assert.deepEqual(keys(findComparisons(g, [])), []);
  });
});

describe("findComparisons: the context bullet", () => {
  const big = (pct, up, down) =>
    sized({
      "Under 250": ["Under 250", 10, 5, 5, 1],
      "250 to 999": ["250 to 999", 10, 5, 5, -0.5],
      "20,000 or more": ["20,000 or more", 3, up, down, pct],
    });
  it("adds the 20,000-or-more group when its percent lies outside a size comparison's ends", () => {
    const big3 = `${bold("20,000 or more resident students")} (3 districts)`;
    assert.equal(
      text(findComparisons([big(1.9, 3, 0)], ["size"])),
      list(
        `${bold("Under 250 resident students")} (10 districts): ${up("1.0")}. 5 get more, 5 get less.`,
        `${bold("250 to 999 resident students")} (10 districts): ${down("0.5")}. 5 get more, 5 get less.`,
        `${big3}: ${up("1.9")}. All 3 get more.`,
      ),
    );
    assert.ok(
      text(findComparisons([big(-0.9, 1, 2)], ["size"])).endsWith(
        `<li>${big3}: ${down("0.9")}. 1 gets more, 2 get less.</li></ul>`,
      ),
    );
    // a group that doesn't move: Under 250 at −0.01% is the high end, and 0.02% is above it
    const still = sized({
      "Under 250": ["Under 250", 10, 5, 5, -0.01],
      "250 to 999": ["250 to 999", 10, 5, 5, -0.5],
      "20,000 or more": ["20,000 or more", 3, 0, 0, 0.02],
    });
    assert.ok(
      text(findComparisons([still], ["size"])).endsWith(
        `<li>${big3}: less than 0.1% change in all. 3 don't change.</li></ul>`,
      ),
    );
  });
  it("leaves it out when the group sits inside the ends, or no size comparison is shown", () => {
    assert.ok(!text(findComparisons([big(0.4, 3, 0)], ["size"])).includes("20,000"));
    const loc = located({ Rural: ["Rural", 10, 5, 5, 1], City: ["City", 10, 5, 5, -1] });
    assert.ok(!text(findComparisons([loc, big(1.9, 3, 0)], ["locale"])).includes("20,000"));
  });
  it("says no group changes by more than the largest percent in any table, rounded up to a decimal", () => {
    // the 0.35% sits in a group of four, and the 0.29% in a share table that isn't a candidate: both count
    const g = [
      {
        key: "size",
        rows: rows([
          ["Under 250", 4, 2, 2, 0.35],
          ["250 to 999", 10, 5, 5, 0.1],
          ["1,000 to 4,999", 10, 5, 5, 0],
        ]),
      },
      { key: "poverty", rows: rows([["Highest quarter", 10, 5, 5, -0.29]]) },
    ];
    const f = findComparisons(g, ["size"]);
    assert.deepEqual(f.context, { kind: "none", max: 0.35 });
    assert.equal(text(f), "<p>No group in the tables below changes by more than 0.4% of its funding in all.</p>");
    // 0.3 stays 0.3, not 0.4
    const e = findComparisons([{ key: "size", rows: rows([["Under 250", 10, 5, 5, -0.3]]) }], ["size"]);
    assert.equal(text(e), "<p>No group in the tables below changes by more than 0.3% of its funding in all.</p>");
  });
});

describe("getCandidates", () => {
  const law = { sped: 1, el: 0.5, poverty: 0.25, foster_nd: 0.25, pregnant_parenting: 1, small: 1 };
  it("is size and locale at current law", () => assert.deepEqual(getCandidates(law, law, LAW_CAP), ["size", "locale"]));
  it("adds each share grouping whose weight differs, in the order poverty, English learners, special education", () => {
    assert.deepEqual(getCandidates({ ...law, sped: 2, poverty: 0.5 }, law, LAW_CAP), [
      "size",
      "locale",
      "poverty",
      "sped",
    ]);
    assert.deepEqual(getCandidates({ ...law, el: 0 }, law, LAW_CAP), ["size", "locale", "el"]);
  });
  it("adds special education share for a cap change alone, and nothing for weights without a share table", () => {
    assert.deepEqual(getCandidates(law, law, 0.12), ["size", "locale", "sped"]);
    assert.deepEqual(getCandidates(law, law, Infinity), ["size", "locale", "sped"]);
    assert.deepEqual(getCandidates({ ...law, foster_nd: 1, pregnant_parenting: 0, small: 2 }, law, LAW_CAP), [
      "size",
      "locale",
    ]);
  });
});

describe("getComparisons", () => {
  // ten districts: 1 to 5 under 250 students in a city, +100 on $10,000 each; 6 to 10 of 500 in a rural area, −100 on $20,000
  const district = (i) => ({
    id: String(i),
    admr: { cur: i <= 5 ? 100 : 500 },
    locale: i <= 5 ? 11 : 41,
    counts: { cur: { poverty: 10, el: 10, sped: 10 } },
  });
  const districts = Array.from({ length: 10 }, (_, k) => district(k + 1));
  const result = Array.from({ length: 10 }, (_, k) => ({
    change: k < 5 ? 100 : -100,
    odeTotal: k < 5 ? 10000 : 20000,
  }));
  const law = { sped: 1, el: 0.5, poverty: 0.25, foster_nd: 0.25, pregnant_parenting: 1, small: 1 };
  it("groups the districts, and takes size before the locale grouping that gives the same split", () => {
    const f = getComparisons(result, districts, law, law, LAW_CAP);
    assert.equal(f.moved, true);
    assert.equal(f.comparisons.length, 1);
    const [{ key, high, low }] = f.comparisons;
    assert.equal(key, "size");
    // under 250: +500 of 50,000 = 1.0%, all five get more; 250 to 999: −500 of 100,000 = −0.5%, all five get less
    assert.deepEqual([high.name, high.n, high.up, high.down, high.pct], ["Under 250", 5, 5, 0, 1]);
    assert.deepEqual([low.name, low.n, low.up, low.down, low.pct], ["250 to 999", 5, 0, 5, -0.5]);
  });
  it("is moved only when a district's change shows as $1 or more", () => {
    const still = result.map((x) => ({ ...x, change: 0.4 }));
    assert.equal(getComparisons(still, districts, law, law, LAW_CAP).moved, false);
  });
});

describe("getShareGroups: ties at a quarter's edge", () => {
  it("splits equal shares by district number, so the same districts land in the same quarters", () => {
    const d = (id) => ({ id, admr: { cur: 25 }, counts: { cur: { poverty: 5, el: 0, sped: 0 } } });
    // by number, 9 before 10 before 100; the middles are at 12.5, 37.5, 62.5 and 87.5 of 100 students: quarters 0, 1, 2, 3
    const g = getShareGroups([d("100"), d("9"), d("10"), d("2")], "poverty");
    assert.deepEqual(g.of, ["Highest quarter", "Second quarter", "Third quarter", "Lowest quarter"]);
  });
});

describe("renderComparisons verb after a count of one", () => {
  it("says 1 gets, not 1 get, in the counts and in the against wording", () => {
    const end = (pct, up, down, mode = "normal") => ({ name: "Rural", n: 5, up, down, none: 5 - up - down, pct, mode });
    const out = renderComparisons({
      moved: true,
      comparisons: [
        { key: "locale", high: end(0.4, 4, 1), low: end(-0.3, 1, 4) },
        { key: "locale", high: end(0.4, 0, 1, "against"), low: end(-0.3, 1, 0, "against") },
      ],
    });
    assert.match(out, /4 get more, 1 gets less\..*1 gets more, 4 get less\./);
    assert.match(out, /but 1 of the 5 gets less\..*but 1 of the 5 gets more\./);
  });
});
