// pattern: functional core
// The flow diagram.

import { escapeHtml } from "../../../assets/html.js";
import { renderIcon } from "../../icons.js";
import { formatSentenceStart, getFlowBoxes, getFlowGroups } from "./rows.js";

// Each step with its citations, as a list under the diagram; an arrow's description comes before "Next:" so it never reads as the next step's
export function buildFlowSteps(v) {
  const box = Object.fromEntries(getFlowBoxes(v).map((b) => [b.id, b]));
  const goes = (b) =>
    v.arrows
      .filter((a) => a.from === b.id)
      .map(
        (a) =>
          `<li${a.open ? ' class="open"' : ""}>${escapeHtml(formatSentenceStart(a.label))} ${a.cite || `<em>(${escapeHtml(a.open)})</em>`}. ` +
          `<span aria-hidden="true">→ </span>Next: <a href="#${v.id}-${a.to}">${escapeHtml(box[a.to].label)}</a></li>`,
      )
      .join("");
  return `<h3>Each step and its source</h3><ol class="flow">${getFlowGroups(v)
    .map(
      (g) =>
        `<li class="flow-row"><p class="flow-row-name">${escapeHtml(g.name)}</p><ul class="flow-boxes">${g.boxes
          .map(
            (b) =>
              `<li class="flow-box${b.open ? " open" : ""}" id="${v.id}-${b.id}"><p class="flow-label">${b.icon ? renderIcon(b.icon, "i flow-i") : ""}<strong>${escapeHtml(b.label)}</strong> ${b.cite || ""}</p>` +
              (b.open ? `<p class="flow-open">Not yet confirmed: ${escapeHtml(b.open)}</p>` : "") +
              (b.stop ? `<p class="flow-stop">${escapeHtml(b.stop.label)} ${b.stop.cite || ""}</p>` : "") +
              (goes(b) ? `<ul class="flow-to">${goes(b)}</ul>` : "") +
              `</li>`,
          )
          .join("")}</ul></li>`,
    )
    .join("")}</ol>`;
}

// The flow as one SVG drawn at build time, desktop first (it scales with the figure; embedded in a narrow one, site.css shows the text version instead): each row of the file is a band of
// containers (groups) side by side on a grid of `columns`, boxes sit in a row inside their container, arrows run box to box.
// A box's optional `stop` (where a path can end) is a smaller line inside the box, under a rule, so arrows never cross it.
// A box's optional `icon` (a name in icons.js) sits above its label, drawn from the page's sprite.
// shortcut: label width is estimated at 0.56em per character, not measured; if a label overflows, shorten it or widen W
export function renderFlow(v) {
  const ids = new Set(getFlowBoxes(v).map((b) => b.id));
  for (const a of v.arrows)
    for (const end of [a.from, a.to])
      if (!ids.has(end))
        throw new Error(`analysis/visuals/${v.id}.json: an arrow goes from ${a.from} to ${a.to}, which isn't a box`);
  const W = 760,
    M = 2,
    GUT = 16,
    PAD = 12,
    GAP = 10,
    ARROW_GAP = 24, // in a group with an arrow between its own boxes, room for that arrow
    BAND = 52,
    FS = 15,
    LH = 19,
    TOP = 32,
    SFS = 13, // stop line font size and line height
    SLH = 16,
    IC = 22, // an icon above the label, and the gap under it
    ICG = 6,
    SX = 10, // a stop line's inset from the box's left edge (wrap keeps its own right margin)
    SI = 14, // the stop mark hanging left of a stop line, and the gap after it
    SIG = 4,
    HEAD = 9; // arrowhead length, in the drawing's units; its tip sits on the path's end
  const colW = (W - 2 * M - GUT * (v.columns - 1)) / v.columns;
  const wrap = (t, w) =>
    t.split(" ").reduce((out, word) => {
      const next = out.length ? `${out.at(-1)} ${word}` : word;
      if (out.length && next.length * FS * 0.56 <= w - 16) out[out.length - 1] = next;
      else out.push(word);
      return out;
    }, []);
  const at = {},
    groups = [];
  let y = M;
  for (const row of v.rows) {
    let col = 0,
      bandH = 0;
    const band = row.groups.map((g) => {
      const x = M + col * (colW + GUT),
        w = g.span * colW + (g.span - 1) * GUT;
      col += g.span;
      const own = new Set(g.boxes.map((b) => b.id));
      const gap = v.arrows.some((a) => own.has(a.from) && own.has(a.to)) ? ARROW_GAP : GAP;
      const bw = Math.min(200, (w - 2 * PAD - gap * (g.boxes.length - 1)) / g.boxes.length);
      const lines = g.boxes.map((b) => wrap(b.label, bw));
      const stops = g.boxes.map((b) => (b.stop ? wrap(b.stop.label, ((bw - SX - SI - SIG) * FS) / SFS) : []));
      const stopH = (i) => (stops[i].length ? 10 + SLH * stops[i].length : 0);
      const iconH = (i) => (g.boxes[i].icon ? IC + ICG : 0);
      // every box in a group shares one label area above the tallest stop, so labels and same-row arrows line up
      const labelH = Math.max(...g.boxes.map((_, i) => 14 + iconH(i) + LH * lines[i].length));
      const bh = labelH + Math.max(...g.boxes.map((_, i) => stopH(i)));
      let bx = x + (w - (g.boxes.length * bw + gap * (g.boxes.length - 1))) / 2;
      g.boxes.forEach((b, i) => {
        at[b.id] = {
          x: bx,
          y: y + TOP,
          w: bw,
          h: bh,
          lines: lines[i],
          stop: stops[i],
          stopH: stopH(i),
          icon: b.icon,
          iconH: iconH(i),
          labelH,
          open: !!b.open,
        };
        bx += bw + gap;
      });
      bandH = Math.max(bandH, TOP + bh + PAD);
      return { name: g.name, x, w };
    });
    for (const g of band) groups.push({ ...g, y, h: bandH });
    y += bandH + BAND;
  }
  const H = y - BAND + M;
  // Arrows leave the bottom of a box (or its side, to a box in the same row) and spread out where several share a box
  const outs = {},
    ins = {};
  for (const a of v.arrows) {
    outs[a.from] = [...(outs[a.from] || []), a];
    ins[a.to] = [...(ins[a.to] || []), a];
  }
  for (const id in ins) ins[id].sort((p, q) => at[p.from].x - at[q.from].x);
  const spread = (list, a, b0, len) => b0 + (len * (list.indexOf(a) + 1)) / (list.length + 1);
  // each arrow as [the part under the container names, the part over them with the head]
  const paths = v.arrows.map((a) => {
    const s = at[a.from],
      t = at[a.to],
      cls = `fs-arrow${a.open ? " open" : ""}`,
      head = (d) => `<path class="${cls}" d="${d}" marker-end="url(#${v.id}-head)"/>`,
      // an optional short `tag` names the branch on the arrow itself, beside its head
      tag = (x, y, anchor) =>
        a.tag ? `<text class="fs-tag" x="${x}" y="${y}" text-anchor="${anchor}">${escapeHtml(a.tag)}</text>` : "";
    if (s.y === t.y) {
      // same row: side to side, at the middle of the label area, so an arrow never meets stop text
      const [x1, x2] = s.x < t.x ? [s.x + s.w, t.x - 3] : [s.x, t.x + t.w + 3];
      const y = s.y + Math.min(s.labelH, t.labelH) / 2;
      return ["", head(`M${x1} ${y}H${x2}`)];
    }
    const x1 = spread(outs[a.from], a, s.x, s.w),
      y1 = s.y + s.h,
      x2 = spread(ins[a.to], a, t.x, t.w),
      y2 = t.y - 3,
      y3 = t.y - TOP, // the curve ends at the top of the target's band, then runs straight down into the head
      mid = (y1 + y3) / 2,
      [sx, tx] = [x1.toFixed(1), x2.toFixed(1)];
    return [
      `<path class="${cls}" d="M${sx} ${y1}C${sx} ${mid} ${tx} ${mid} ${tx} ${y3}"/>`,
      // shortcut: the tag's width is estimated and its place isn't checked against the group name; move one if they meet
      head(`M${tx} ${y3}V${y2}`) +
        (x2 + 6 + (a.tag || "").length * SFS * 0.56 > W - M
          ? tag(x2 - 6, y3 + 21, "end")
          : tag(x2 + 6, y3 + 21, "start")),
    ];
  });
  const n = (x) => +x.toFixed(1);
  const stopY = (b) => b.y + b.h - b.stopH + 4 + SFS; // the stop text's first baseline, under the rule
  return (
    `<div class="flow-svg"><svg viewBox="0 0 ${W} ${n(H)}" role="img" aria-label="${escapeHtml(v.title)}. The text version follows." focusable="false">` +
    `<defs><marker id="${v.id}-head" viewBox="0 0 10 10" refX="10" refY="5" markerUnits="userSpaceOnUse" markerWidth="${HEAD}" markerHeight="${HEAD}" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fs-head"/></marker></defs>` +
    groups
      .map((g) => `<rect class="fs-group" x="${n(g.x)}" y="${n(g.y)}" width="${n(g.w)}" height="${n(g.h)}" rx="12"/>`)
      .join("") +
    paths.map((p) => p[0]).join("") + // curves go under the container names' halo, so a crossing curve never hides a name
    groups
      .map((g) => `<text class="fs-group-name" x="${n(g.x + PAD)}" y="${n(g.y + 21)}">${escapeHtml(g.name)}</text>`)
      .join("") +
    paths.map((p) => p[1]).join("") + // the straight stretch into each head goes over, so no arrow looks cut off
    Object.values(at)
      .map(
        (b) =>
          `<rect class="fs-box${b.open ? " open" : ""}" x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" rx="8"/>` +
          (b.icon
            ? `<use href="#i-${b.icon}" class="fs-icon" x="${n(b.x + (b.w - IC) / 2)}" y="${n(b.y + (b.labelH - b.iconH - LH * b.lines.length) / 2)}" width="${IC}" height="${IC}"/>`
            : "") +
          `<text class="fs-label" x="${n(b.x + b.w / 2)}" y="${n(b.y + (b.labelH - b.iconH - LH * b.lines.length) / 2 + b.iconH + FS)}">${b.lines.map((line, i) => `<tspan x="${n(b.x + b.w / 2)}"${i ? ` dy="${LH}"` : ""}>${escapeHtml(line)}</tspan>`).join("")}</text>` +
          (b.stop.length
            ? `<path class="fs-stop-rule" d="M${n(b.x + 8)} ${n(b.y + b.h - b.stopH)}H${n(b.x + b.w - 8)}"/>` +
              // the stop mark hangs at the left, the stop text lines up after it (no width estimate needed)
              `<use href="#i-stop" class="fs-mark" x="${n(b.x + SX)}" y="${n(stopY(b) - SI + 2)}" width="${SI}" height="${SI}"/>` +
              `<text class="fs-stop" x="${n(b.x + SX + SI + SIG)}" y="${n(stopY(b))}">${b.stop.map((line, i) => `<tspan x="${n(b.x + SX + SI + SIG)}"${i ? ` dy="${SLH}"` : ""}>${escapeHtml(line)}</tspan>`).join("")}</text>`
            : ""),
      )
      .join("") +
    `</svg></div>`
  );
}
