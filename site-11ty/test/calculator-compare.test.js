// The summary at the top of "Who gains and loses" (#534): which groupings the formula calculator names and how the
// text reads. Fixtures are buildGroups()-style rows worked by hand; the figures in each expected bullet follow from them.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildStudentRows, findComparisons, getCandidates, getComparisons } from "../src/assets/calculator-results.js";
import { renderComparisons, renderStudentRows } from "../src/assets/calculator-view.js";
import { LAW_CAP } from "../src/assets/ssf-formula.js";

// a group: [name, districts, get more, get less, percent]; the total takes the percent's sign, the rest don't change
const rows = (list) =>
  list.map(([name, n, up, down, pct]) => ({
    name,
    n,
    up,
    down,
    none: n - up - down,
    total: pct * 1000,
    pct,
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
const find = (groupings, candidates = [], students = []) => findComparisons(groupings, students, candidates);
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
    const f = find([g, ...NONE.slice(1)]);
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
    const f = find([g]);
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
      text(find([low])),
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
      text(find([high])),
      list(
        `${bold("City districts")} (10): less than 0.1% change in all. 5 get more, 5 get less.`,
        `${bold("Rural districts")} (40): ${down("0.4")}. 5 get more, 30 get less, 5 don't change.`,
      ),
    );
  });
  it("labels the suburban group, and escapes a group's name", () => {
    const end = (name) => ({ name, n: 5, up: 5, down: 0, none: 0, pct: 1, mode: "normal" });
    const found = (key, high, low) => ({
      moved: true,
      students: [],
      comparisons: [{ key, high: end(high), low: end(low) }],
    });
    assert.ok(text(found("locale", "Suburb", "Town")).includes(`${bold("Suburban districts")} (5)`));
    assert.ok(text(found("size", "<b>", "Under 250")).includes(bold("&#60;b&#62; resident students")));
  });
  it("hides the text when no district moves", () => {
    const f = find([sized({ "Under 250": ["Under 250", 10, 5, 5, 1], "250 to 999": ["250 to 999", 10, 5, 5, -1] })]);
    assert.ok(text(f).length > 0);
    assert.equal(text({ ...f, moved: false }), "");
  });
  it("leaves a zero count out, and says 1 doesn't change", () => {
    const g = {
      key: "locale",
      rows: rows([
        ["Rural", 50, 46, 0, 2],
        ["City", 118, 0, 117, -1],
      ]),
    };
    const out = text(find([g]));
    assert.ok(out.includes("46 get more, 4 don't change."), out);
    assert.ok(out.includes("117 get less, 1 doesn't change."), out);
  });
});

describe("findComparisons: which grouping of districts", () => {
  const two = (high, low) => [
    ["Rural", 10, 5, 5, high],
    ["Town", 10, 5, 5, 0],
    ["Suburb", 10, 5, 5, 0],
    ["City", 10, 5, 5, low],
  ];
  const keys = (f) => f.comparisons.map((c) => c.key);
  it("needs a spread of 0.2 points and ends pointing opposite ways, or one that doesn't move", () => {
    // 0.1 − (−0.1) = 0.2 qualifies; 0.15 − (−0.04) is under 0.2 points
    assert.deepEqual(keys(find([{ key: "locale", rows: rows(two(0.1, -0.1)) }])), ["locale"]);
    assert.deepEqual(keys(find([{ key: "locale", rows: rows(two(0.15, -0.04)) }])), []);
    // same direction, spread 0.3: 0.5 and 0.2 both get more
    const same = rows([
      ["Rural", 10, 5, 5, 0.5],
      ["Town", 10, 5, 5, 0.3],
      ["Suburb", 10, 5, 5, 0.3],
      ["City", 10, 5, 5, 0.2],
    ]);
    assert.deepEqual(keys(find([{ key: "locale", rows: same }])), []);
    // one end that doesn't move: 0.5 against 0.04
    const still = rows([
      ["Rural", 10, 5, 5, 0.5],
      ["Town", 10, 5, 5, 0.3],
      ["Suburb", 10, 5, 5, 0.3],
      ["City", 10, 5, 5, 0.04],
    ]);
    assert.deepEqual(keys(find([{ key: "locale", rows: still }])), ["locale"]);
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
    const f = find([g]);
    assert.equal(f.comparisons[0].high.name, "250 to 999");
    assert.equal(f.comparisons[0].low.name, "1,000 to 4,999");
  });
  it("names only the grouping with the wider spread, size on a tie", () => {
    const g = (key, names, s) => ({
      key,
      rows: rows([
        [names[0], 10, 5, 5, s],
        [names[1], 10, 5, 5, -s],
      ]),
    });
    const both = (z, l) => [g("size", ["Under 250", "250 to 999"], z), g("locale", ["Rural", "City"], l)];
    assert.deepEqual(keys(find(both(1, 0.5))), ["size"]);
    assert.deepEqual(keys(find(both(0.5, 1.5))), ["locale"]);
    assert.deepEqual(keys(find(both(1, 1))), ["size"]);
  });
});

// a kind of student's row, worked by hand: up and down are students, of 100
const student = (key, median, perStudent, up, down, students = 100) => ({
  key,
  students,
  median,
  perStudent,
  up,
  down,
  same: 100 - up - down,
  upPct: up,
  downPct: down,
});

describe("the student bullets", () => {
  // the average differs from the median, so the two can't be swapped unnoticed
  const STUDENTS = [
    student("all", 1.6, 2.4, 49, 51, 526947),
    student("poverty", 56.4, 57.6, 66, 34, 57941),
    student("el", -12, -7.6, 30, 61),
    student("sped", -0.4, 3, 50, 50),
  ];
  const split = [sized({ "Under 250": ["Under 250", 10, 5, 5, 1], "250 to 999": ["250 to 999", 10, 5, 5, -1] })];
  const item = (name, count, share, middle, average) =>
    `${bold(name)} (${count}): ${share}. ${middle}; the average is ${average}.`;
  const gets = (tone, change) =>
    `The middle student's district gets <span class="calc-${tone}">${change} per student</span>`;
  const STILL = "The middle student's district changes under $1 per student";
  const POVERTY = item(
    "Students counted in poverty",
    "57,941",
    "66% are in districts that get more, 34% less",
    gets("up", "$56 more"),
    "$58 more",
  );
  const ALL = item(
    "All resident students",
    "526,947",
    "49% are in districts that get more, 51% less",
    gets("up", "$2 more"),
    "$2 more",
  );
  const only = (x) => text({ moved: true, students: [x], comparisons: [], context: null });
  it("leads with the shares, then the median, tinted, and the average", () => {
    assert.equal(only(STUDENTS[1]), list(POVERTY));
    // a median that falls beside an average that rises
    assert.equal(
      only(student("poverty", -53.2, 99.4, 44, 56, 57941)),
      list(
        item(
          "Students counted in poverty",
          "57,941",
          "44% are in districts that get more, 56% less",
          gets("down", "$53 less"),
          "$99 more",
        ),
      ),
    );
  });
  it("states one side alone, and rounds both figures to the dollar like the table", () => {
    assert.equal(
      only(student("el", -12, -8.4, 0, 99)),
      list(item("English learners", "100", "99% are in districts that get less", gets("down", "$12 less"), "$8 less")),
    );
    assert.equal(
      only(student("el", 7, 0.3, 99.6, 0.4)),
      list(
        item("English learners", "100", "100% are in districts that get more", gets("up", "$7 more"), "less than $1"),
      ),
    );
  });
  it("says less than $1, untinted, for a median or an average under a dollar, and none when no share rounds up", () => {
    assert.equal(
      only(student("sped", 0.2, -0.3, 0, 0)),
      list(item("Students in special education", "100", "None are in districts that change", STILL, "less than $1")),
    );
    assert.equal(
      only(student("sped", -0.4, 3, 50, 50)),
      list(
        item("Students in special education", "100", "50% are in districts that get more, 50% less", STILL, "$3 more"),
      ),
    );
  });
  it("puts the changed kinds first, all students after them, then the district bullets", () => {
    // el falls; sped is under $1, with half each way
    const found = find(split, ["poverty", "el", "sped"], STUDENTS);
    assert.equal(
      text(found),
      list(
        POVERTY,
        item(
          "English learners",
          "100",
          "30% are in districts that get more, 61% less",
          gets("down", "$12 less"),
          "$8 less",
        ),
        item("Students in special education", "100", "50% are in districts that get more, 50% less", STILL, "$3 more"),
        ALL,
        `${bold("Under 250 resident students")} (10 districts): ${up("1.0")}. 5 get more, 5 get less.`,
        `${bold("250 to 999 resident students")} (10 districts): ${down("1.0")}. 5 get more, 5 get less.`,
      ),
    );
  });
  it("gives all students only beside a changed kind", () => {
    assert.ok(!text(find(split, [], STUDENTS)).includes("All resident students"));
    assert.ok(text(find(split, ["poverty"], STUDENTS)).includes(`<li>${POVERTY}</li><li>${ALL}</li>`));
  });
  it("needs no district comparison, and then says nothing about the groups", () => {
    assert.equal(text({ ...find(NONE, ["poverty"], STUDENTS), moved: true }), list(POVERTY, ALL));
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
      text(find([big(1.9, 3, 0)])),
      list(
        `${bold("Under 250 resident students")} (10 districts): ${up("1.0")}. 5 get more, 5 get less.`,
        `${bold("250 to 999 resident students")} (10 districts): ${down("0.5")}. 5 get more, 5 get less.`,
        `${big3}: ${up("1.9")}. All 3 get more.`,
      ),
    );
    assert.ok(
      text(find([big(-0.9, 1, 2)])).endsWith(`<li>${big3}: ${down("0.9")}. 1 gets more, 2 get less.</li></ul>`),
    );
    // a group that doesn't move: Under 250 at −0.01% is the high end, and 0.02% is above it
    const still = sized({
      "Under 250": ["Under 250", 10, 5, 5, -0.01],
      "250 to 999": ["250 to 999", 10, 5, 5, -0.5],
      "20,000 or more": ["20,000 or more", 3, 0, 0, 0.02],
    });
    assert.ok(text(find([still])).endsWith(`<li>${big3}: less than 0.1% change in all. 3 don't change.</li></ul>`));
  });
  it("leaves it out when the group sits inside the ends, or no size comparison is shown", () => {
    assert.ok(!text(find([big(0.4, 3, 0)])).includes("20,000"));
    const loc = located({ Rural: ["Rural", 10, 5, 5, 2], City: ["City", 10, 5, 5, -2] });
    assert.ok(!text(find([loc, big(1.9, 3, 0)])).includes("20,000"));
  });
  it("says no group changes by more than the largest percent in any group, rounded up to a decimal", () => {
    // the 0.35% sits in a group of four, never an end: it still counts
    const g = [
      {
        key: "size",
        rows: rows([
          ["Under 250", 4, 2, 2, 0.35],
          ["250 to 999", 10, 5, 5, 0.1],
          ["1,000 to 4,999", 10, 5, 5, 0],
        ]),
      },
    ];
    const f = find(g);
    assert.deepEqual(f.context, { kind: "none", max: 0.35 });
    assert.equal(text(f), "<p>No size or locale group changes by more than 0.4% of its funding in all.</p>");
    // 0.3 stays 0.3, not 0.4
    const e = find([{ key: "size", rows: rows([["Under 250", 10, 5, 5, -0.3]]) }]);
    assert.equal(text(e), "<p>No size or locale group changes by more than 0.3% of its funding in all.</p>");
  });
});

describe("getCandidates", () => {
  const law = { sped: 1, el: 0.5, poverty: 0.25, foster_nd: 0.25, pregnant_parenting: 1, small: 1 };
  it("is empty at current law", () => assert.deepEqual(getCandidates(law, law, LAW_CAP), []));
  it("is each kind whose weight differs, in the order poverty, English learners, special education", () => {
    assert.deepEqual(getCandidates({ ...law, sped: 2, poverty: 0.5 }, law, LAW_CAP), ["poverty", "sped"]);
    assert.deepEqual(getCandidates({ ...law, el: 0 }, law, LAW_CAP), ["el"]);
  });
  it("adds special education for a cap change alone, and nothing for weights without a row", () => {
    assert.deepEqual(getCandidates(law, law, 0.12), ["sped"]);
    assert.deepEqual(getCandidates(law, law, Infinity), ["sped"]);
    assert.deepEqual(getCandidates({ ...law, foster_nd: 1, pregnant_parenting: 0, small: 2 }, law, LAW_CAP), []);
  });
});

describe("buildStudentRows", () => {
  const d = (id, admr, poverty, el, sped, child) => ({
    id,
    admr: { cur: admr },
    counts: { cur: { poverty, el, sped } },
    ...(child === undefined ? {} : { iep: { cur: { child } } }),
  });
  // a: +1,000 on 100 students = $10 each. b: −600 on 300 = −$2. c: +0.40 on 10 = $0.04, which counts as no change.
  // z has no students, so it's left out. The rows are in another order than the districts: they join by id.
  const districts = [d("a", 100, 40, 0, 8, 10), d("b", 300, 20, 30, 45), d("c", 10, 0, 10, 2), d("z", 0, 5, 5, 5)];
  const result = [
    { id: "z", total: 999, odeTotal: 0 },
    { id: "c", total: 100.4, odeTotal: 100 },
    { id: "b", total: 2400, odeTotal: 3000 },
    { id: "a", total: 6000, odeTotal: 5000 },
  ];
  const [all, poverty, el, sped] = buildStudentRows(result, districts);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
  it("counts each kind's students and averages their districts' change per resident student", () => {
    assert.deepEqual(
      [all, poverty, el, sped].map((x) => [x.key, x.students]),
      [
        ["all", 410],
        ["poverty", 60],
        ["el", 40],
        // the IEP child count for a (10, not 8), the department's count for b and c
        ["sped", 57],
      ],
    );
    near(all.perStudent, (1000 - 600 + 0.4) / 410);
    near(poverty.perStudent, (40 * 10 + 20 * -2) / 60);
    near(el.perStudent, (30 * -2 + 10 * 0.04) / 40);
    near(sped.perStudent, (10 * 10 + 45 * -2 + 2 * 0.04) / 57);
  });
  it("counts the students in districts that get more, less or neither", () => {
    assert.deepEqual([all.up, all.down, all.same], [100, 300, 10]);
    near(all.upPct, 10000 / 410);
    near(all.downPct, 30000 / 410);
    assert.deepEqual([el.up, el.down, el.same], [0, 30, 10]);
    assert.deepEqual([poverty.upPct, sped.up], [(40 / 60) * 100, 10]);
  });
  it("takes the middle student's district: the first from the lowest change to reach half the students", () => {
    // b −$2, c $0.04, a +$10 (z has no students). all: half of 410 is 205, passed in b (300). poverty: half of 60
    // is 30, b has 20, so a. el: half of 40 is 20, b (30). sped: half of 57 is 28.5, b (45).
    assert.deepEqual(
      [all, poverty, el, sped].map((x) => x.median),
      [-2, 10, -2, -2],
    );
  });
  it("takes the lower of two middle students on an even split, and either district of a tie", () => {
    // each district: [id, students counted in poverty, change in dollars], on 100 resident students
    const median = (list) => {
      const made = list.map(([id, students]) => d(id, 100, students, 0, 0));
      const changed = list.map(([id, , change]) => ({ id, total: 1000 + change, odeTotal: 1000 }));
      return buildStudentRows(changed, made)[1].median;
    };
    // +$7 and −$3 per student, listed high first
    const even = [
      ["a", 10, 700],
      ["b", 10, -300],
    ];
    const odd = [
      ["a", 11, 700],
      ["b", 10, -300],
    ];
    const tie = [
      ["b", 10, 700],
      ["a", 10, 700],
      ["c", 19, -300],
    ];
    assert.deepEqual([even, odd, tie].map(median), [-3, 7, 7]);
  });
  it("gives zeros for a kind no district has", () => {
    const [, none] = buildStudentRows(result, [d("a", 100, 0, 0, 0)]);
    assert.deepEqual([none.students, none.median, none.perStudent, none.upPct, none.downPct], [0, 0, 0, 0, 0]);
  });
});

describe("renderStudentRows", () => {
  it("writes a row per kind: count, median and average signed and tinted, whole percents", () => {
    assert.equal(
      renderStudentRows([
        student("all", -0.3, 7.2, 49.4, 50.6, 526947.4),
        student("poverty", 56.4, -12.4, 34, 66, 57941),
      ]),
      '<tr><th scope="row">All resident students</th><td>526,947</td><td>$0</td><td class="calc-up">+$7</td><td>49%</td><td>51%</td></tr>' +
        '<tr><th scope="row">Counted in poverty</th><td>57,941</td><td class="calc-up">+$56</td><td class="calc-down">−$12</td><td>34%</td><td>66%</td></tr>',
    );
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
    id: String(k + 1),
    total: (k < 5 ? 10000 : 20000) + (k < 5 ? 100 : -100),
    change: k < 5 ? 100 : -100,
    odeTotal: k < 5 ? 10000 : 20000,
  }));
  const law = { sped: 1, el: 0.5, poverty: 0.25, foster_nd: 0.25, pregnant_parenting: 1, small: 1 };
  it("groups the districts, and takes size before the locale grouping that gives the same split", () => {
    const f = getComparisons(result, districts, { weights: law, law, cap: LAW_CAP });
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
    assert.equal(getComparisons(still, districts, { weights: law, law, cap: LAW_CAP }).moved, false);
  });
});

describe("renderComparisons verb after a count of one", () => {
  it("says 1 gets, not 1 get, in the counts and in the against wording", () => {
    const end = (pct, up, down, mode = "normal") => ({ name: "Rural", n: 5, up, down, none: 5 - up - down, pct, mode });
    const out = renderComparisons({
      moved: true,
      students: [],
      comparisons: [
        { key: "locale", high: end(0.4, 4, 1), low: end(-0.3, 1, 4) },
        { key: "locale", high: end(0.4, 0, 1, "against"), low: end(-0.3, 1, 0, "against") },
      ],
    });
    assert.match(out, /4 get more, 1 gets less\..*1 gets more, 4 get less\./);
    assert.match(out, /but 1 of the 5 gets less\..*but 1 of the 5 gets more\./);
  });
});
