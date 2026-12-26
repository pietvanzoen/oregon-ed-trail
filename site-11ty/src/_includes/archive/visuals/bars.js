// pattern: functional core
// The bars visual.

import { escapeHtml } from "../../../assets/html.js";
import { computeNiceScale, formatAmount, formatMoney, isMoneyUnit } from "../format.js";
import { formatRefs, getBarRow, getRow, renderNotesBlock, renderVizLinks } from "./rows.js";

// a year range such as 2025-27 doesn't break at its hyphen
function formatBarLabel(b) {
  return escapeHtml(b.label).replace(/(\d)-(\d)/g, "$1\u2011$2");
}
// A value beside its bar. When the unit line above names the unit, only screen readers get it again
function renderBarValue(v, r) {
  const text = formatAmount(r.value, r.unit, "bar");
  const unit = ` ${v.unit}`;
  return text.endsWith(unit) && v.subtitle?.toLowerCase().includes(v.unit.toLowerCase())
    ? `${escapeHtml(text.slice(0, -unit.length))}<span class="vh">${escapeHtml(unit)}</span>`
    : escapeHtml(text);
}
// The rows of a chart with no stacked bar: each label on its bar, the longest bar filling its column (adr/20261226-0142-labels-on-the-bars.md)
function renderLabelledBars(ctx, v, values) {
  const longest = Math.max(...values);
  return v.bars
    .map(
      (b, i) =>
        `<tr role="row" class="viz-r--${b.style || "budgeted"}" style="--size:${(values[i] / longest).toFixed(4)}">` +
        `<th scope="row" role="rowheader"><span class="viz-r-bar" aria-hidden="true"></span><span class="viz-r-name">${formatBarLabel(b)}</span></th>` +
        `<td role="cell">${renderBarValue(v, getBarRow(ctx, v, b))}</td></tr>`,
    )
    .join("");
}

// Bars as a table drawn with our own CSS, from $0 (adr/20261202-2144-simpler-bar-charts.md). Each label says what kind of
// figure its bar is, so colour is never the only cue. Under it, one section is both the notes and the text version:
// each bar's label, value and note (a stacked bar's parts are listed under it), then the chart's notes; collapsed where the chart is embedded, open on its own page.
export function renderBars(ctx, v, here) {
  const values = v.bars.map((b) => Number(getBarRow(ctx, v, b).value));
  const { step, top } = computeNiceScale(values, 9, `analysis/visuals/${v.id}.json`);
  // a part's value, and its share of the bar when the part names one (a derived row, as a pie slice's share)
  // a share always prints as a percent, whatever its row's unit; under 0.1% it would read 0.0%, so it shows as <0.1%
  const partValue = (b, x) => {
    const r = getRow(ctx, v, x.ref, x.column ?? b.column);
    if (!x.share) return formatMoney(r);
    const s = getRow(ctx, v, x.share).value;
    return `${formatMoney(r)} (${Number(s) || !Number(r.value) ? `${s}%` : "<0.1%"})`;
  };
  const swatch = (style) => `<span class="viz-swatch viz-swatch--${style}" aria-hidden="true"></span>`;
  const row = (b) => {
    const r = getBarRow(ctx, v, b);
    const style = b.style || "budgeted";
    const segs = (b.parts || [{ ref: b.ref }])
      .map(
        (x) =>
          `<span class="viz-seg viz-seg--${x.style || style}" style="flex:${Number(getRow(ctx, v, x.ref, x.column ?? b.column).value)}"></span>`,
      )
      .join("");
    return (
      `<tr role="row" class="viz-row viz-row--${style}" style="--size:${(Number(r.value) / top).toFixed(4)}">` +
      `<th scope="row" role="rowheader"><span class="viz-name">${formatBarLabel(b)}</span></th><td role="cell">${b.ref ? `<span class="viz-value">${escapeHtml(formatAmount(r.value, r.unit, "bar"))}</span>` : ""}` +
      `<span class="viz-track" aria-hidden="true"><span class="viz-bar${b.parts ? " viz-stack" : ""}">${segs}</span></span>` +
      (b.parts // hatched and dotted parts have no label of their own, so they're named here
        ? `<ul class="viz-parts">${b.parts.map((x) => `<li>${swatch(x.style || style)}<span>${escapeHtml(x.label)}: ${escapeHtml(partValue(b, x))}</span></li>`).join("")}</ul>`
        : "") +
      `</td></tr>`
    );
  };
  const list =
    `<ul class="viz-fn">${v.bars.map((b) => `<li><span class="viz-fn-bar">${escapeHtml(b.label)}${b.ref ? `: ${escapeHtml(formatMoney(getRow(ctx, v, b.ref, b.column)))}` : ""}.</span>${b.parts ? ` Parts: ${b.parts.map((x) => `${escapeHtml(x.label)}, ${escapeHtml(partValue(b, x))}`).join("; ")}.` : ""}${b.note ? ` ${renderVizLinks(ctx, escapeHtml(formatRefs(ctx, v, b.note)))}` : ""}</li>`).join("")}</ul>` +
    (v.notes?.length
      ? `<ul class="viz-notes">${v.notes.map((n) => `<li>${renderVizLinks(ctx, escapeHtml(formatRefs(ctx, v, n)))}</li>`).join("")}</ul>`
      : "");
  // roles keep the table semantics that the CSS display values drop in some browsers. An aria-label, because the glossary adds links to
  // a caption, and a table role allows no links there
  const head = `<thead class="vh" role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Item</th><th scope="col" role="columnheader">Amount</th></tr></thead>`;
  const subtitle = v.subtitle ? escapeHtml(v.subtitle) : "";
  const chart = v.bars.some((b) => b.parts)
    ? `<p class="viz-sub">${subtitle ? `${subtitle} ` : ""}Gridlines every ${escapeHtml(formatAmount(step, v.unit, "step"))}, from ${["%", "percent"].includes(v.unit) ? "0%" : isMoneyUnit(v.unit) ? "$0" : "0"}.</p>` +
      `<table class="viz-bars" role="table" aria-label="${escapeHtml(v.title)}" style="--step:${(step / top).toFixed(4)}">${head}<tbody role="rowgroup">${v.bars.map(row).join("")}</tbody></table>`
    : `${subtitle ? `<p class="viz-sub">${subtitle}</p>` : ""}<table class="viz-rows" role="table" aria-label="${escapeHtml(v.title)}">${head}<tbody role="rowgroup">${renderLabelledBars(ctx, v, values)}</tbody></table>`;
  return chart + renderNotesBlock(here, "Notes and text version", list); // the rows' sources are listed on the chart's own page, under Sources
}
