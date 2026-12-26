// pattern: functional core
// The strip (adr/20261226-1117-strip-charts-one-dot-per-district.md): one dot per district along one scale, sized by its
// students, so the spread shows; the text version is a table of every district.

import { escapeHtml } from "../../../assets/html.js";
import { formatAmount, formatPlainNumber } from "../format.js";
import { buildStripLayout } from "./layout.js";
import { formatRefs, getRow, renderNotesBlock, renderVizLinks } from "./rows.js";

// the two drawings' widths in px, near the widths they show at, so their text keeps about its size
const WIDE = 760;
const NARROW = 320;

function formatUsd(value) {
  return formatAmount(value, "$");
}

// Each district in the visual's data file, with its own derived row: `value` plus the district's id
function getDistricts(ctx, v) {
  return ctx.tables[`${v.districts}.csv`].map((r) => ({
    name: r.district,
    county: r.county,
    students: Number(getRow(ctx, v, `data/${v.districts}/${r.id}`, v.size).value),
    value: Number(getRow(ctx, v, `${v.value}_${r.id}`).value),
  }));
}

// A dot's note, one fact a line: strip-notes.js shows it on hover or tap
function renderDotTitle(v, d) {
  return [
    d.name,
    `${d.county} County`,
    `${v.value_label}: ${formatUsd(d.value)}`,
    `${v.size_label}: ${formatPlainNumber(d.students)}`,
  ]
    .map(escapeHtml)
    .join("\n");
}

// at: buildStripLayout()'s result; cls: which of the two drawings this is
function renderPlot(v, at, average, cls) {
  const { width } = at;
  const px = (n) => n.toFixed(1);
  const line = (x, lineCls) =>
    `<line class="${lineCls}" x1="${px(x)}" y1="${at.top - 12}" x2="${px(x)}" y2="${px(at.base)}"/>`;
  const last = at.ticks.length - 1;
  const ticks = at.ticks.map(
    (t, i) =>
      line(t.x, "strip-grid") +
      (t.label
        ? `<text x="${px(t.x)}" y="${px(at.base + 18)}" text-anchor="${i === 0 ? "start" : i === last ? "end" : "middle"}">${formatUsd(t.value)}</text>`
        : ""),
  );
  const dots = at.placed.map(
    ({ d, cx, cy, r, past }) =>
      `<circle${past ? ' class="strip-out"' : ""} cx="${px(cx)}" cy="${px(at.mid + cy)}" r="${px(r)}"><title>${renderDotTitle(v, d)}</title></circle>`,
  );
  // the label opens to whichever side of its line has more room
  const right = at.average < width / 2;
  return (
    `<svg class="strip-svg ${cls}" viewBox="0 0 ${width} ${px(at.H)}" role="img" aria-label="${escapeHtml(v.title)}. The text version follows." focusable="false">` +
    ticks.join("") +
    `<line class="strip-axis" x1="0" y1="${px(at.base)}" x2="${width}" y2="${px(at.base)}"/>` +
    dots.join("") +
    line(at.average, "strip-avg") +
    `<text class="strip-lab" x="${px(at.average + (right ? 5 : -5))}" y="14" text-anchor="${right ? "start" : "end"}">State average ${formatUsd(average)}</text></svg>`
  );
}

export function renderStrip(ctx, v, here) {
  const districts = getDistricts(ctx, v);
  const average = Number(getRow(ctx, v, v.value).value);
  const wide = buildStripLayout(districts, average, WIDE);
  const { from, to, placed } = wide;
  const past = placed
    .filter((x) => x.past)
    .map((x) => x.d)
    .sort((a, b) => b.value - a.value);
  const pastText = past.length
    ? `<p class="strip-past">${past.length} ${past.length === 1 ? "district is" : "districts are"} past ${formatUsd(to)}, drawn at the right edge with a dark outline: ${past.map((d) => `${escapeHtml(d.name)} (${formatUsd(d.value)})`).join(", ")}.</p>`
    : "";
  const table =
    `<section class="viz-line-scroll" aria-label="${escapeHtml(v.title)}: table" tabindex="0"><table class="viz-line-table"><caption class="vh">${escapeHtml(v.title)}</caption>` +
    `<thead><tr><th scope="col">District, county</th><th scope="col">${escapeHtml(v.size_label)}</th><th scope="col">${escapeHtml(v.value_label)}</th></tr></thead><tbody>` +
    [...districts]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(
        (d) =>
          `<tr><th scope="row">${escapeHtml(d.name)}<span class="strip-county">${escapeHtml(d.county)} County</span></th><td>${formatPlainNumber(d.students)}</td><td>${formatUsd(d.value)}</td></tr>`,
      )
      .join("") +
    `</tbody></table></section>`;
  const notes = (v.notes || []).map((t) => `<li>${renderVizLinks(ctx, escapeHtml(formatRefs(ctx, v, t)))}</li>`);
  return (
    `<p class="viz-sub">${v.subtitle ? `${escapeHtml(v.subtitle)} ` : ""}Each dot is a district; a bigger dot has more students. The scale runs from ${formatUsd(from)} to ${formatUsd(to)}.</p>` +
    `<div class="strip-plot">${renderPlot(v, wide, average, "strip-wide")}` +
    renderPlot(v, buildStripLayout(districts, average, NARROW), average, "strip-narrow") +
    `<p class="dot-note" hidden></p></div><script type="module" src="/assets/strip-notes.js"></script>` +
    pastText +
    renderNotesBlock(
      here,
      "Notes and text version",
      table + (notes.length ? `<ul class="viz-notes">${notes.join("")}</ul>` : ""),
    )
  );
}
