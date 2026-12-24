// Writes test/fixtures/calc-compare-review.txt: the summary at the settings the maintainer reads before merge (#534).
// Run `node test/calc-compare-review.mjs` after changing the selection or the templates; calculator-compare-sweep.test.js
// fails when the file is stale. The sweep and unit tests are the tests; this is the output to read.
import fs from "node:fs";
import { parse } from "csv-parse/sync";
import { buildFormulaModel } from "../src/_includes/archive/pages/tools.js";
import { getComparisons } from "../src/assets/calculator-results.js";
import { renderComparisons } from "../src/assets/calculator-view.js";
import { computeResults, LAW_CAP } from "../src/assets/ssf-formula.js";

const DATA = new URL("../../analysis/data/", import.meta.url);
const csv = (f) => parse(fs.readFileSync(new URL(f, DATA), "utf8"), { columns: true });
export const model = buildFormulaModel({
  "ssf_districts_2026-27.csv": csv("ssf_districts_2026-27.csv"),
  "ssf_statewide_2026-27.csv": csv("ssf_statewide_2026-27.csv"),
  "district_ids.csv": csv("district_ids.csv"),
});

// the picks and the text at one setting
export function run(changes = {}, cap = LAW_CAP) {
  const weights = { ...model.weights, ...changes };
  const { rows } = computeResults(model, weights, cap);
  const picks = getComparisons(rows, model.districts, weights, model.weights, cap);
  return { rows, picks, text: renderComparisons(picks) };
}

export const REVIEW_FILE = new URL("fixtures/calc-compare-review.txt", import.meta.url);
const REVIEW = [
  [{ poverty: 0.26 }],
  [{ poverty: 0.5 }],
  [{ poverty: 1 }],
  [{ el: 0 }],
  [{ el: 0.75 }],
  [{ el: 1 }],
  [{ sped: 0.5 }],
  [{ sped: 1.5 }],
  [{ small: 0.5 }],
  [{ small: 2 }],
  [{}, Infinity],
  [{ poverty: 0.5, el: 1 }],
];
// the summary's HTML as plain text to read, each bullet on a line of its own
export function toPlainText(html) {
  return html
    .replace(/<li>/g, "\n- ")
    .replace(/<[^>]+>/g, "");
}
export function buildReview() {
  return REVIEW.map(([changes, cap]) => {
    const label = [...Object.entries(changes).map(([k, v]) => `${k} ${v}`), ...(cap ? ["cap none"] : [])].join(", ");
    return `${label}\n${toPlainText(run(changes, cap).text) || "(hidden: no district moves)"}\n`;
  }).join("\n");
}

// not when the test runner loads it as a test file
if (!process.env.NODE_TEST_CONTEXT) fs.writeFileSync(REVIEW_FILE, buildReview());
