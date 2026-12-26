// The bills list's filter with no page (src/assets/bill-filter-core.js)
import assert from "node:assert/strict";
import { it } from "node:test";
import { filterBillRows, formatShowAll } from "../src/assets/bill-filter-core.js";

const rows = [
  { text: "HB 2953 State School Fund Remove the special education cap", tags: ["funding", "house"] },
  { text: "SB 317 Special education cap", tags: ["funding", "senate", "recent"] },
  { text: "HB 2007 Summer learning", tags: ["house", "recent"] },
];
const hits = (query, on = []) =>
  filterBillRows(rows, query, on)
    .map((shown, i) => (shown ? i : -1))
    .filter((i) => i >= 0);

it("matches every word, in any order and case", () => {
  assert.deepEqual(hits(""), [0, 1, 2]);
  assert.deepEqual(hits("cap SPECIAL"), [0, 1]);
  assert.deepEqual(hits("cap summer"), []);
});
it("finds a number with or without its space or letters", () => {
  assert.deepEqual(hits("hb2953"), [0]);
  assert.deepEqual(hits("HB 2953"), [0]);
  assert.deepEqual(hits("2953"), [0]);
});
it("needs every filter that is on, but either chamber when both are", () => {
  assert.deepEqual(hits("", ["funding"]), [0, 1]);
  assert.deepEqual(hits("", ["funding", "recent"]), [1]);
  assert.deepEqual(hits("", ["house", "senate"]), [0, 1, 2]);
  assert.deepEqual(hits("", ["funding", "senate"]), [1]);
});
it("words the button by what it does next", () => {
  assert.equal(formatShowAll(241, false), "Show all 241");
  assert.equal(formatShowAll(241, true), "Show fewer");
});
