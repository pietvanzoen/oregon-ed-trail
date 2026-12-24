// The "Who gains and loses" summary (#534) on the real 2026-27 data, over about 270 settings: the invariants that must
// hold whatever the weights are, and the four picks the thresholds are tuned to keep. The unit cases are in calculator-compare.test.js.
import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import {
  buildGroups,
  buildStudentRows,
  countMoves,
  getDirection,
  getLocaleName,
  getSizeGroup,
  LOCALE_NAMES,
  SIZE_NAMES,
  STUDENT_KEYS,
} from "../src/assets/calculator-results.js";
import { KEYS, LAW_CAP } from "../src/assets/ssf-formula.js";
import { buildReview, model, REVIEW_FILE, run, toPlainText } from "./calc-compare-review.mjs";

const { districts } = model;

// each weight alone across its range (0 to 3 by 0.25; small 0.5 to 2), the cap alone, every pair of weights at three
// values, each share weight with no cap across its range and each weight alone at a 12% cap
const range = (lo, hi) => Array.from({ length: Math.round((hi - lo) / 0.25) + 1 }, (_, i) => lo + i * 0.25);
const RANGE = (k) => (k === "small" ? range(0.5, 2) : range(0, 3));
const THREE = (k) => (k === "small" ? [0.5, 1.25, 2] : [0, 1.5, 3]);
const SETTINGS = [
  ...KEYS.flatMap((k) => RANGE(k).map((v) => [{ [k]: v }, LAW_CAP])),
  ...[0.11, 0.12, 0.15, Infinity].map((cap) => [{}, cap]),
  ...KEYS.flatMap((a, i) =>
    KEYS.slice(i + 1).flatMap((b) => THREE(a).flatMap((x) => THREE(b).map((y) => [{ [a]: x, [b]: y }, LAW_CAP]))),
  ),
  ...STUDENT_KEYS.flatMap((k) => RANGE(k).map((v) => [{ [k]: v }, Infinity])),
  ...KEYS.flatMap((k) => THREE(k).map((v) => [{ [k]: v }, 0.12])),
];

const BANNED =
  "cut cuts lose loses losers win wins winners hit hurt hurts penalize punish reward favor favors benefit benefits fair unfair shortchange windfall only just sharply significantly dramatically because should".split(
    " ",
  );
const BANNED_RE = new RegExp(`\\b(${BANNED.join("|")})\\b`, "i");
const words = (s) => s.split(/\s+/).filter(Boolean).length;

// the groups as the tables build them, to check the picks against
const bySize = districts.map((d) => getSizeGroup(d.admr.cur));
const byLocale = districts.map((d) => getLocaleName(d.locale));
function buildTable(rows, key) {
  if (key === "size") return buildGroups(rows, bySize, SIZE_NAMES);
  return buildGroups(rows, byLocale, LOCALE_NAMES);
}
const LABELS = {
  poverty: "Students counted in poverty",
  el: "English learners",
  sped: "Special education students",
  all: "All resident students",
};

// each student bullet is for a changed kind, in order, then all students; its figures are the table's row
function checkStudents(picks, rows, items, changes, cap) {
  const changed = STUDENT_KEYS.filter(
    (k) => (k in changes && changes[k] !== model.weights[k]) || (k === "sped" && cap !== LAW_CAP),
  );
  const keys = changed.length ? [...changed, "all"] : [];
  assert.deepEqual(
    picks.students.map((x) => x.key),
    keys,
  );
  const table = buildStudentRows(rows, districts);
  for (const [i, x] of picks.students.entries()) {
    assert.deepEqual(
      x,
      table.find((t) => t.key === x.key),
    );
    const item = items[i];
    assert.ok(
      item.startsWith(`<li><strong>${LABELS[x.key]}</strong> (${Math.round(x.students).toLocaleString("en-US")})`),
      item,
    );
    // the median alone is tinted
    assert.equal(item.includes('class="calc-up"'), getDirection(x.median) > 0, item);
    assert.equal(item.includes('class="calc-down"'), getDirection(x.median) < 0, item);
    const said = (v) => `$${Math.round(Math.abs(v)).toLocaleString("en-US")} ${v > 0 ? "more" : "less"}`;
    const plain = item.replace(/<[^>]+>/g, "");
    const middle =
      getDirection(x.median) === 0
        ? "district changes by less than $1 per student;"
        : `district gets ${said(x.median)} per student;`;
    const average = getDirection(x.perStudent) === 0 ? "less than $1" : said(x.perStudent);
    assert.ok(plain.includes(middle), item);
    assert.ok(plain.endsWith(`the average is ${average}.`), item);
  }
}

describe("the summary over the sweep", () => {
  it("covers about 270 settings", () =>
    assert.ok(SETTINGS.length >= 250 && SETTINGS.length <= 350, String(SETTINGS.length)));
  for (const [changes, cap] of SETTINGS) {
    const name = `${JSON.stringify(changes)}, cap ${cap}`;
    it(`holds the invariants at ${name}`, () => {
      const { rows, picks, text: html } = run(changes, cap);
      assert.ok(picks.comparisons.length <= 1);
      const ends = [
        ...picks.comparisons.flatMap((c) => [
          [c.key, c.high],
          [c.key, c.low],
        ]),
        ...(picks.context?.kind === "large" ? [["size", picks.context.end]] : []),
      ];
      for (const [key, end] of ends) {
        // every figure is its table row's
        const row = buildTable(rows, key).find((x) => x.name === end.name);
        for (const f of ["n", "up", "down", "total", "pct"]) assert.equal(end[f], row[f], `${key} ${end.name} ${f}`);
        // a group named as getting more has a positive total, and one getting less a negative total
        if (end.mode !== "still") assert.ok(end.pct > 0 ? end.total > 0 : end.total < 0);
      }
      for (const c of picks.comparisons)
        for (const end of [c.high, c.low]) assert.ok(end.n >= 5, "an end under five districts");
      // the summary shows when a district moves, and then says something
      const { up, down } = countMoves(rows);
      assert.equal(html !== "", up + down > 0);
      if (!html) return;
      // the student bullets first, then one for each end, in order, tinted as its total goes
      const all = html.match(/<li>.*?<\/li>/g) ?? [];
      assert.equal(all.length, picks.students.length + ends.length);
      checkStudents(picks, rows, all, changes, cap);
      const items = all.slice(picks.students.length);
      for (const [i, [, end]] of ends.entries()) {
        assert.equal(items[i].includes('class="calc-up"'), end.mode !== "still" && end.total > 0, items[i]);
        assert.equal(items[i].includes('class="calc-down"'), end.mode !== "still" && end.total < 0, items[i]);
        assert.ok(items[i].includes(`${Math.abs(end.pct).toFixed(1)}%`) || end.mode === "still", items[i]);
      }
      const text = toPlainText(html);
      // 30 words a bullet; the under-$1 median form runs to 31
      for (const line of text.split("\n"))
        assert.ok(
          words(line) <= (line.includes("changes by less than $1 per student") ? 31 : 30),
          `${words(line)} words: ${line}`,
        );
      assert.ok(words(text.replaceAll("\n- ", "\n")) <= 150, `${words(text)} words`);
      assert.ok(text.startsWith("Compared with current law:") || picks.context?.kind === "none");
      assert.doesNotMatch(text, BANNED_RE);
      // the same input gives the same text
      assert.equal(run(changes, cap).text, html);
    });
  }
});

describe("the acceptance picks", () => {
  const student = (r) => r.picks.students[0]?.key;
  const district = (r) => r.picks.comparisons[0]?.key;
  it("names poverty and all students at poverty 0.26, and no district group", () => {
    const r = run({ poverty: 0.26 });
    assert.equal(student(r), "poverty");
    assert.equal(r.picks.comparisons.length, 0);
    assert.equal(r.picks.context, undefined);
  });
  it("puts students in poverty first at poverty 0.5", () => assert.equal(student(run({ poverty: 0.5 })), "poverty"));
  it("names size and no kind of student at small school corrections 2", () => {
    const r = run({ small: 2 });
    assert.equal(district(r), "size");
    assert.equal(r.picks.students.length, 0);
  });
  it("puts special education students first for no cap alone", () => assert.equal(student(run({}, Infinity)), "sped"));
});

describe("the review set", () => {
  // the stated exception to code.md's "never copied from the code's output": this file records the summary for the
  // maintainer to read before merge; the sweep above is what tests them
  it("is what node test/calc-compare-review.mjs writes now", () =>
    assert.equal(fs.readFileSync(REVIEW_FILE, "utf8"), buildReview()));
});
