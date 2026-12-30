// The poverty count switch (#642): the Census estimate or the department's Students Experiencing Poverty (SEP) count.
import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import { parse } from "csv-parse/sync";
import { buildCsvFile, formatCsvFileName } from "../src/assets/calculator-csv.js";
import {
  computePovertyAdded,
  countDeptStudents,
  countStudents,
  getCandidates,
} from "../src/assets/calculator-results.js";
import { buildWeightChips, formatPovertyNote, renderRow, renderStudents } from "../src/assets/calculator-view.js";
import { buildPovertyModel, computeResults, countSep, KEYS } from "../src/assets/ssf-formula.js";

const LAW = { sped: 1, el: 0.5, poverty: 0.25, foster_nd: 0.25, pregnant_parenting: 1, small: 1 };
const none = { sped: 0, el: 0, poverty: 0, foster_nd: 0, pregnant_parenting: 0, small: 0 };
// two districts of 100 weighted students at $4,500 and a ratio of 1, nothing outside them. One has 40 students in
// poverty by the Census, 10 in foster care and an SEP count of 90; Two has 8 and no SEP count
function buildDistrict(id, poverty, foster_nd, more = {}) {
  const counts = { ...none, poverty, foster_nd };
  return {
    ...{ id, name: id, county: "X", ext: 100, cur: 100, prior: 90, target: 4500, trans: 0, local: 0, adj: 0 },
    ...{ ssf: 450000, gpg: 450000, pages: { est: 1, cur: 1, prior: 1 }, locale: 11 },
    ...{ admr: { cur: 80, prior: 80 }, postgrad: { cur: 0, prior: 0 } },
    counts: { cur: counts, prior: { ...counts } },
    ...more,
  };
}
const model = {
  pot: 900000,
  ratio: 1,
  weights: LAW,
  districts: [buildDistrict("One", 40, 10, { sep: 90 }), buildDistrict("Two", 8, 0)],
};
const sep = buildPovertyModel(model, "sep");
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b} (±${tol})`);

describe("counting students in poverty", () => {
  it("takes the foster care line's students off the SEP count, never below 0", () => {
    assert.equal(countSep(90, 10), 80);
    assert.equal(countSep(5, 7), 0);
  });
  it("leaves the model alone for the Census count", () => assert.equal(buildPovertyModel(model, "census"), model));
  it("counts SEP less foster care in both years and keeps the Census count where there is no SEP count", () => {
    const [one, two] = sep.districts;
    assert.deepEqual([one.counts.cur.poverty, one.counts.prior.poverty, one.povertyDept.cur], [80, 80, 40]);
    assert.deepEqual([two.counts.cur.poverty, two.censusKept], [8, true]);
    assert.equal(model.districts[0].counts.cur.poverty, 40);
  });
  it("adds the extra students at the poverty weight and shares the same money", () => {
    // One: 80 x 0.25 - 40 x 0.25 = 10 more weighted students, 110 of 210; 900,000 x 110/210 = 471,428.57
    const { rows } = computeResults(sep, LAW);
    near(rows[0].added.cur, 10);
    near(rows[0].grant, 471428.571428);
    near(rows[1].grant, 428571.428571);
  });
  it("applies a new weight to the new count and takes off the department's count at its own weight", () => {
    // One: 80 x 0.5 - 40 x 0.25 = 30; Two: 8 x 0.5 - 8 x 0.25 = 2
    const { rows } = computeResults(sep, { ...LAW, poverty: 0.5 });
    near(rows[0].added.cur, 30);
    near(rows[1].added.cur, 2);
  });
});

describe("what the page shows for the SEP count", () => {
  it("counts the students it adds statewide", () => {
    assert.equal(computePovertyAdded(sep.districts), 40);
    assert.equal(countStudents(sep.districts, KEYS).poverty, 88);
    assert.equal(countDeptStudents(sep.districts, KEYS).poverty, 48);
    assert.equal(formatPovertyNote(sep.districts).text, "Counts 40 more students in poverty than the Census count");
    assert.equal(formatPovertyNote(model.districts).text, "");
  });
  it("names the count in the chips and the file name", () => {
    assert.match(buildWeightChips(LAW, LAW, 0.11, "sep"), /Poverty count: Census → SEP/);
    assert.equal(formatCsvFileName(LAW, LAW, 0.11, "sep"), "ssf-calculation-2026-27-sep.csv");
    assert.equal(
      formatCsvFileName(LAW, { ...LAW, poverty: 0.5 }, 0.12, "sep"),
      "ssf-calculation-2026-27-poverty0.5-sep-cap12.csv",
    );
  });
  it("gives students in poverty a bullet when only the count changes", () => {
    assert.deepEqual(getCandidates(LAW, LAW, 0.11, "sep"), ["poverty"]);
    assert.deepEqual(getCandidates(LAW, LAW, 0.11), []);
  });
  it("marks a district that keeps the Census count", () => {
    const { rows } = computeResults(sep, LAW);
    assert.match(renderRow(rows[1]), /href="#calc-census"/);
    assert.doesNotMatch(renderRow(rows[0]), /calc-census/);
    assert.doesNotMatch(renderRow(computeResults(model, LAW).rows[1]), /calc-census/);
  });
  it("shows both counts in the students table", () => {
    assert.match(renderStudents(sep.districts[0], LAW), /Poverty, SEP count.*80\.00.*Census count.*40\.00/);
    assert.match(renderStudents(sep.districts[1], LAW), /Poverty, Census count \(no SEP count published\)/);
  });
  it("carries the counts in the CSV", () => {
    const [one, two, out] = parse(buildCsvFile(sep, LAW, 0.11).text, { columns: true });
    assert.deepEqual(
      [one.poverty_count, one.poverty_source, one.sep, one.poverty_dept_cur, one.poverty_counted_cur],
      ["sep", "sep", "90", "40", "80"],
    );
    assert.deepEqual(
      [two.poverty_count, two.poverty_source, two.sep, two.poverty_dept_cur, two.poverty_counted_cur],
      ["sep", "census", "", "8", "8"],
    );
    assert.deepEqual([out.poverty_count, out.poverty_source], ["sep", ""]);
    const [law] = parse(buildCsvFile(model, LAW, 0.11).text, { columns: true });
    assert.deepEqual(
      [law.poverty_count, law.poverty_source, law.sep, law.poverty_counted_cur],
      ["census", "census", "90", "40"],
    );
  });
});

// The department's own estimate of each district's change with SEP counts, on its 2023-24 figures (records request
// ODEPRR-2026-0982). It leaves foster care students in SEP, holds the districts' total, and gives a district whose SEP
// count is suppressed (0 in its sheet) the whole Census count; this test does the same and must match every district.
describe("the department's 2023-24 comparison", () => {
  const file = new URL("../../analysis/data/sep_comparison_2023-24.csv", import.meta.url);
  const rows = parse(fs.readFileSync(file, "utf8"), { columns: true });
  const pot = rows.reduce((t, r) => t + Number(r.general_purpose_grant), 0);
  const districts = rows.map((r) => {
    const ext = Number(r.extended_admw);
    const gpg = Number(r.general_purpose_grant);
    return buildDistrict(r.district, Number(r.census_poverty_public), 0, {
      ...{ ext, cur: ext, prior: 0, gpg, ssf: gpg, target: 4500 + 25 * Number(r.experience_difference) },
      sep: Number(r.sep) || Number(r.census_poverty),
    });
  });
  const ratio = pot / districts.reduce((t, d) => t + d.target * d.ext, 0);
  const base = { pot, ratio, weights: LAW, districts };

  it("is rebuilt for all 197 districts within a cent", () => {
    const result = computeResults(buildPovertyModel(base, "sep"), LAW);
    assert.equal(rows.length, 197);
    for (const [i, r] of rows.entries()) near(result.rows[i].change, Number(r.sep_change), 0.01);
  });
});
