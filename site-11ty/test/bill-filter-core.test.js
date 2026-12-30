// The bills list's filter with no page (src/assets/bill-filter-core.js)
import assert from "node:assert/strict";
import { it } from "node:test";
import {
  computeCardView,
  computeGroupView,
  filterBillRows,
  filterPeopleRows,
  findPick,
  formatBills,
  formatListQuery,
  formatMatches,
  formatShowAll,
} from "../src/assets/bill-filter-core.js";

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
it("finds the bill a draft (LC) number became, and only by its whole number after LC", () => {
  const bills = [
    { text: "SB 302 Kindergarten tests", tags: [], lc: 779 },
    { text: "SB 779 Roads and LC districts", tags: [], lc: 7790 },
    { text: "SB 3 No draft number", tags: [] },
  ];
  const find = (query) => filterBillRows(bills, query, []);
  assert.deepEqual(find("LC 779"), [true, false, false]);
  assert.deepEqual(find("lc0779-1"), [true, false, false]); // as the Legislature's files write it, with a version
  assert.deepEqual(find("tests lc 779"), [true, false, false]);
  assert.deepEqual(find("roads lc 779"), [false, false, false]);
  assert.deepEqual(find("779"), [false, true, false]);
  assert.deepEqual(find("lc"), [false, true, false]);
});
it("needs every filter that is on, but either chamber when both are", () => {
  assert.deepEqual(hits("", ["funding"]), [0, 1]);
  assert.deepEqual(hits("", ["funding", "recent"]), [1]);
  assert.deepEqual(hits("", ["house", "senate"]), [0, 1, 2]);
  assert.deepEqual(hits("", ["funding", "senate"]), [1]);
});
it("shows either party when both are on, still within the chamber", () => {
  const members = [
    { text: "A", tags: ["house", "dem"] },
    { text: "B", tags: ["house", "rep"] },
    { text: "C", tags: ["senate", "rep"] },
    { text: "D", tags: ["house"] }, // neither party
  ];
  assert.deepEqual(filterBillRows(members, "", ["dem", "rep"]), [true, true, true, false]);
  assert.deepEqual(filterBillRows(members, "", ["dem", "rep", "house"]), [true, true, false, false]);
});
it("finds a legislator's district by its whole number", () => {
  const people = [
    "Ann Dee House District 5",
    "Bo Fox House District 15 · last listed in the 2023-24 interim · 5 bills",
    "Cy Gee Senate District 5",
  ];
  const rows = people.map((text) => ({ text, tags: [] }));
  assert.deepEqual(filterPeopleRows(rows, "district 5", []), [true, false, true]);
  assert.deepEqual(filterPeopleRows(rows, "5 house", []), [true, false, false]);
  assert.deepEqual(filterPeopleRows(rows, "24", []), [false, false, false]);
  assert.deepEqual(filterPeopleRows(rows, "fox", []), [false, true, false]);
});
it("words the button by what it does next, and a count of bills", () => {
  assert.equal(formatShowAll(241, false), "Show all 241");
  assert.equal(formatShowAll(241, true), "Show fewer");
  assert.deepEqual([0, 1, 2].map(formatBills), ["0 bills", "1 bill", "2 bills"]);
});
it("says how many bills match a search, and when none do", () => {
  assert.equal(formatMatches(2, 53, true), "2 of 53 shown");
  assert.equal(formatMatches(0, 53, true), "No bills match.");
  assert.equal(formatMatches(53, 53, false), "");
});
it("shows six of a group's bills until it's opened", () => {
  const view = (n, open) => computeGroupView([false, ...Array(n).fill(true)], open);
  const six = Array(6).fill("show");
  assert.deepEqual(view(6, false), { states: ["out", ...six], count: 6, hasMore: false });
  assert.deepEqual(view(7, false), { states: ["out", ...six, "over"], count: 7, hasMore: true });
  assert.deepEqual(view(7, true), { states: ["out", ...six, "show"], count: 7, hasMore: true });
  assert.deepEqual(view(0, false), { states: ["out"], count: 0, hasMore: false });
});
it("adds up a card's groups, and hides it only when a filter leaves it none", () => {
  assert.deepEqual(computeCardView([2, 0, 3], true), { count: 5, hidden: false });
  assert.deepEqual(computeCardView([0, 0], true), { count: 0, hidden: true });
  assert.deepEqual(computeCardView([], false), { count: 0, hidden: false });
});
it("puts a linked filter and the menu's choice in the address, and nothing when neither is on", () => {
  assert.equal(formatListQuery("", ""), "");
  assert.equal(formatListQuery(undefined, "committee=house-education"), "?committee=house-education");
  assert.equal(formatListQuery("funding", "sponsor=ruiz"), "?show=funding&sponsor=ruiz");
});
it("finds the menu's choice in a shared link, if the list has it", () => {
  const values = ["", "committee=house-education", "sponsor=dee", "sponsor=ruiz"];
  assert.equal(findPick("?show=funding&sponsor=ruiz", values), "sponsor=ruiz");
  assert.equal(findPick("?committee=house-education", values), "committee=house-education");
  assert.equal(findPick("?sponsor=house-education", values), ""); // the right id under the wrong name
  assert.equal(findPick("?sponsor=nobody", values), "");
  assert.equal(findPick("", values), "");
});
