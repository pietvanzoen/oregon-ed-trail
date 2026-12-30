// pattern: imperative shell
// The formula calculator page (#358): reads the page, runs ssf-formula.js, calculator-results.js and
// calculator-view.js, and writes the results back.

import { buildCsvFile } from "./calculator-csv.js";
import { encodeQuery, parseQuery } from "./calculator-link.js";
import {
  buildGroups,
  buildOutsideRow,
  buildScatterPoints,
  buildStudentRows,
  computeSummary,
  computeWeightEffects,
  countStudents,
  findComparisons,
  formatCapValue,
  getCandidates,
  getLocaleName,
  getSizeGroup,
  getWeightBounds,
  LOCALE_NAMES,
  readCap,
  readWeights,
  SIZE_NAMES,
} from "./calculator-results.js";
import {
  buildWeightChips,
  buildWorkedExample,
  filterVisibleRows,
  formatCapNote,
  formatPovertyNote,
  formatShare,
  formatSpokenSummary,
  formatSumNote,
  formatUsd,
  formatWeightNote,
  getNextSort,
  renderComparisons,
  renderExample,
  renderGroups,
  renderRow,
  renderStudentRows,
  renderStudents,
  renderSwarm,
  renderTip,
  renderWeightEffects,
  toModeRows,
} from "./calculator-view.js";
import { addDotNotes } from "./dot-notes.js";
import { buildPovertyModel, computeResults, computeSum, getDeptPoverty, KEYS, LAW_CAP } from "./ssf-formula.js";

// current law's model; update() switches its poverty count
const lawModel = JSON.parse(document.getElementById("calc-data").textContent);
// biome-ignore lint/style/useNamingConvention: $ is the usual shorthand for a DOM lookup
const $ = (id) => document.getElementById(id);
const heads = [...document.querySelectorAll(".calc-sort")];
let sort = { key: "name", dir: 1 };
let said;
let linkTimer;
// current law's results, for the side-by-side figures, and each weight's students statewide (2026-27 count)
const law = computeResults(lawModel, lawModel.weights);
const bySize = lawModel.districts.map((d) => getSizeGroup(d.admr.cur));
const byLocale = lawModel.districts.map((d) => getLocaleName(d.locale));
function setTone(el, tone) {
  el.classList.remove("calc-up", "calc-down");
  if (tone) el.classList.add(tone);
}

let last; // the latest results, so the chart can be redrawn at a new width without the rest of the page
let points = [];
let drawn;
function drawChart() {
  const { r } = last;
  points = buildScatterPoints(r.rows, lawModel.districts);
  const html = `${renderSwarm(points, $("calc-scatter").clientWidth)}<p class="dot-note" hidden></p>`;
  // a tap on the chart blurs a weight box, which reruns update(): keep the open note when nothing changed
  if (html !== drawn) $("calc-scatter").innerHTML = drawn = html;
}
addDotNotes($("calc-scatter"), (circle) => renderTip(points[circle.dataset.i]));

// shout: show input errors (on change, not on every keystroke, so a half-typed "0." doesn't flash one)
function update(shout = false) {
  const model = buildPovertyModel(lawModel, $("w-poverty_count").value);
  const { weights, invalid } = readWeights(
    Object.fromEntries(KEYS.map((k) => [k, $(`w-${k}`).valueAsNumber])),
    model.weights,
  );
  for (const k of KEYS) {
    if (!invalid.includes(k)) {
      $(`w-${k}`).removeAttribute("aria-invalid");
      $(`w-${k}-error`).textContent = "";
    } else if (shout) {
      $(`w-${k}`).setAttribute("aria-invalid", "true");
      $(`w-${k}-error`).textContent =
        `Enter a number from ${getWeightBounds(k).join(" to ")}. Using current law's ${model.weights[k].toFixed(2)} until then.`;
    }
  }
  const cap = readCap($("w-cap").value);
  const r = computeResults(model, weights, cap);
  const s = computeSummary(r, model.pot);
  const c = formatCapNote(model.districts, cap);
  $("w-cap-diff").textContent = c.text;
  setTone($("w-cap-diff"), c.tone);
  setTone($("w-cap"), c.tone);
  if ($("d-cap") !== document.activeElement) $("d-cap").value = $("w-cap").value;
  setTone($("d-cap"), c.tone);
  const p = formatPovertyNote(model.districts);
  $("w-poverty_count-diff").textContent = p.text;
  setTone($("w-poverty_count-diff"), p.tone);
  setTone($("w-poverty_count"), p.tone);
  if ($("d-poverty_count") !== document.activeElement) $("d-poverty_count").value = $("w-poverty_count").value;
  setTone($("d-poverty_count"), p.tone);
  $("calc-census").hidden = !model.povertyCount;
  const students = countStudents(model.districts, KEYS, cap);
  $("w-poverty-n").textContent = Math.round(students.poverty).toLocaleString("en-US");
  const deptPoverty = computeSum(model.districts, (d) => getDeptPoverty(d, "cur"));
  for (const k of KEYS) {
    const w = formatWeightNote(weights[k], model.weights[k], students[k], k === "poverty" ? deptPoverty : students[k]);
    $(`w-${k}-diff`).textContent = w.text;
    setTone($(`w-${k}-diff`), w.tone);
    setTone($(`w-${k}`), w.tone);
    // the side copy follows the form, except while it's the box being typed in
    const d = $(`d-${k}`);
    if (d !== document.activeElement) d.value = $(`w-${k}`).value;
    setTone(d, w.tone);
    d.toggleAttribute("aria-invalid", $(`w-${k}`).hasAttribute("aria-invalid"));
  }
  $("calc-ratio-2").textContent = r.ratio.toFixed(9);
  $("calc-base").textContent = formatUsd(r.weighted);
  $("calc-chips").innerHTML = buildWeightChips(weights, model.weights, cap, model.povertyCount);
  $("calc-gain").textContent = formatUsd(s.gain);
  $("calc-gain-pct").textContent = formatShare(s.share);
  $("calc-hold").textContent = formatUsd(s.loss);
  $("calc-counts").textContent = `${s.up} more, ${s.down} less`;
  $("calc-none").textContent = s.none;
  last = { r, weights, cap, model };
  drawChart();
  setShareStatus("");
  // the address follows the form once typing pauses (Safari throws past 100 replaceState calls in 10 seconds)
  clearTimeout(linkTimer);
  linkTimer = setTimeout(writeLink, 600);
  // one spoken summary, once typing pauses, in place of three bare live numbers
  clearTimeout(said);
  said = setTimeout(() => {
    $("calc-say").textContent = formatSpokenSummary(s, model.pot);
  }, 600);
  // six more runs of the formula, so only while the panel is open; opening it reruns update()
  if ($("calc-effects-box").open)
    $("calc-effects").innerHTML = renderWeightEffects(computeWeightEffects(model, weights, cap));
  const groupings = [
    { key: "size", rows: buildGroups(r.rows, bySize, SIZE_NAMES) },
    { key: "locale", rows: buildGroups(r.rows, byLocale, LOCALE_NAMES) },
  ];
  for (const g of groupings) $(`calc-by-${g.key}`).innerHTML = renderGroups(g.rows);
  const studentRows = buildStudentRows(r.rows, model.districts);
  $("calc-by-student").innerHTML = renderStudentRows(studentRows);
  const compare = renderComparisons(
    findComparisons(groupings, studentRows, getCandidates(weights, model.weights, cap, model.povertyCount)),
  );
  $("calc-compare").innerHTML = compare;
  $("calc-compare").hidden = !compare;
  const id = $("calc-ex").value;
  $("calc-ex-students").innerHTML = renderStudents(
    model.districts.find((d) => d.id === id),
    weights,
    cap,
  );
  $("calc-ex-rows").innerHTML = renderExample(
    buildWorkedExample(
      model.districts.find((d) => d.id === id),
      r.rows.find((x) => x.id === id),
      r.ratio,
      law.rows.find((x) => x.id === id),
      law.ratio,
      model.docs,
      model.ratio,
    ),
  );
  const query = $("calc-filter").value;
  const mode = document.querySelector('input[name="calc-view"]:checked').value;
  const all = [...r.rows, buildOutsideRow(r, model.ratio)];
  const rows = filterVisibleRows(toModeRows(all, mode), { query, ...sort });
  $("calc-rows").innerHTML = rows.map(renderRow).join("");
  $("calc-sum").textContent = formatSumNote(all, r);
  $("calc-shown").textContent = query.trim() ? `${rows.length} of ${all.length} rows` : "";
}

// this page's address with the weights, cap and poverty count in the boxes; without the hash, so a shared link opens at the top
function getLink() {
  const { weights, cap, model } = last;
  const settings = { weights, cap, povertyCount: model.povertyCount ?? "census" };
  return location.pathname + encodeQuery(location.search, settings, lawModel.weights);
}
function writeLink() {
  clearTimeout(linkTimer);
  history.replaceState(history.state, "", getLink() + location.hash);
}
// leaving within the 600 ms would otherwise keep the old address, which the next load would apply over the form
addEventListener("pagehide", writeLink);
// the side panel's copy is visual only (aria-hidden), so the message is announced once
function setShareStatus(text) {
  $("calc-share-status").textContent = text;
  $("calc-dock-status").textContent = text;
}
// the device's share sheet where there is one, otherwise the clipboard
$("calc-share").addEventListener("click", async () => {
  const url = new URL(getLink(), location.href).href;
  setShareStatus(""); // so a second click is announced again
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // the reader closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    setShareStatus("Link copied.");
  } catch {
    setShareStatus("Couldn't copy the link. Copy it from the address bar.");
  }
});

// the CSV of every step at the settings in the form, saved from the page; the status goes to the live region
$("calc-csv").addEventListener("click", () => {
  const { weights, cap, model } = last;
  const { name, text } = buildCsvFile(model, weights, cap);
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  clearTimeout(said); // a pending summary would replace the status
  $("calc-say").textContent = `Downloaded ${name}, ${model.districts.length + 1} rows.`;
});

for (const b of heads)
  b.addEventListener("click", () => {
    sort = getNextSort(sort, b.dataset.sort);
    for (const h of heads) h.parentElement.removeAttribute("aria-sort");
    b.parentElement.setAttribute("aria-sort", sort.dir > 0 ? "ascending" : "descending");
    update();
  });
$("calc-form").addEventListener("input", () => update());
$("calc-form").addEventListener("change", () => update(true));
$("calc-filter").addEventListener("input", () => update());
$("calc-ex").addEventListener("change", () => update());
$("calc-effects-box").addEventListener("toggle", () => update());
$("calc-view").addEventListener("change", () => update());
// a district's name in the table opens its worked example (the link's #one-district-step-by-step scrolls there)
$("calc-rows").addEventListener("click", (e) => {
  const a = e.target.closest("a[data-ex]");
  if (!a) return;
  $("calc-ex").value = a.dataset.ex;
  update();
});
// the side copy of the weights writes into the form, which stays the one source
$("calc-dock").addEventListener("input", (e) => {
  $(`w-${e.target.dataset.k}`).value = e.target.value;
  update();
});
$("calc-dock").addEventListener("change", () => update(true));
$("calc-dock-reset").addEventListener("click", () => $("calc-reset").click());
$("calc-dock-share").addEventListener("click", () => $("calc-share").click());
$("calc-dock-csv").addEventListener("click", () => $("calc-csv").click());
// Escape hides the side panel's tooltips until the pointer or focus moves on (WCAG 1.4.13)
const dockActions = $("calc-dock-share").parentElement;
addEventListener("keydown", (e) => {
  if (e.key === "Escape") dockActions.classList.add("tip-off");
});
for (const type of ["pointerleave", "focusout"])
  dockActions.addEventListener(type, () => dockActions.classList.remove("tip-off"));
$("calc-reset").addEventListener("click", () => {
  for (const k of KEYS) $(`w-${k}`).value = lawModel.weights[k];
  $("w-cap").value = formatCapValue(LAW_CAP);
  $("w-poverty_count").value = "census";
  update(true);
});
// a link's weights, cap and poverty count fill the form; with no query, keep what the browser restored on back or reload
const shared = parseQuery(location.search, lawModel.weights);
if (shared) {
  for (const k of KEYS) $(`w-${k}`).value = shared.weights[k];
  $("w-cap").value = formatCapValue(shared.cap);
  $("w-poverty_count").value = shared.povertyCount;
}
update(true);
// the chart is drawn to the box's width in pixels, so redraw only it, and only when that width changes
let drawnAt = $("calc-scatter").clientWidth;
const chartSize = new ResizeObserver(() => {
  if ($("calc-scatter").clientWidth === drawnAt) return;
  drawnAt = $("calc-scatter").clientWidth;
  drawChart();
});
chartSize.observe($("calc-scatter"));
