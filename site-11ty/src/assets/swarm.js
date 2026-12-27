// pattern: functional core
// Packs dots along one axis (a beeswarm): the formula calculator's "Who gains and loses" chart and the strip visual
// (src/_includes/archive/visuals/strip.js) share it. dot-notes.js shows a note for the dot under the pointer.

import { escapeHtml } from "./html.js";

// the value at fraction f of the way through the sorted list (0 for an empty one)
export function computeQuantile(values, f) {
  return [...values].sort((a, b) => a - b)[Math.floor(f * (values.length - 1))] ?? 0;
}

// dots: each with its place on the axis (cx, px) and a weight its area grows with; other keys are kept. flat: every
// dot stays on the middle line. Returns the dots biggest first, each with its radius r and its height cy from the
// middle line, and the plot's half height
export function buildSwarm(dots, { narrow = false, flat = false } = {}) {
  const most = Math.max(1, ...dots.map((d) => d.weight));
  // biggest first, each at the nearest free height above or below the middle.
  // When many districts share a value the stack grows tall, so the dots shrink until it fits.
  const tallest = narrow ? 80 : 110;
  const lay = (size) => {
    const placed = [];
    for (const dot of [...dots].sort((a, b) => b.weight - a.weight)) {
      const at = { ...dot, r: 2.5 + Math.sqrt(dot.weight / most) * size, cy: 0 };
      // each dot it could touch rules out a band of heights; take the free height nearest the middle
      const bands = placed.flatMap((q) => {
        const gap = q.r + at.r - 0.25 * Math.min(q.r, at.r);
        const dx = Math.abs(q.cx - at.cx);
        return dx < gap ? [[q.cy - Math.sqrt(gap ** 2 - dx ** 2), q.cy + Math.sqrt(gap ** 2 - dx ** 2)]] : [];
      });
      const free = (y) => bands.every(([lo, hi]) => y <= lo || y >= hi);
      if (!flat) at.cy = [0, ...bands.flat()].sort((a, b) => Math.abs(a) - Math.abs(b)).find(free) ?? 0;
      placed.push(at);
    }
    return placed;
  };
  // 2.5px plus a part that grows with the weight, so even the smallest dots differ in size
  let size = narrow ? 14 : 22;
  let placed = lay(size);
  // dots never overlap: a tall stack first shrinks the dots a little, then the plot grows; past twice its usual
  // height the dots shrink further (to 2.5px at the least) before it grows again
  const extent = () => Math.max(...placed.map((d) => Math.abs(d.cy) + d.r));
  const shrink = (floor, limit) => {
    while (size > floor && extent() > limit) {
      size = Math.max(floor, size * 0.8);
      placed = lay(size);
    }
  };
  shrink(size * 0.6, tallest);
  shrink(1, 1.5 * tallest);
  // the plot keeps at least one height, so the calculator's doesn't jump while typing at ordinary weights
  return { placed, half: Math.max(tallest, extent()) };
}

// The dot nearest a pointer, by the distance to its edge (below 0 inside it), within near px, as small dots are hard to
// hit; dots: each circle's centre and radius in page px. Returns the dot's position in the list, or -1.
export function findNearestDot(dots, x, y, near = 16) {
  let best = -1;
  let gap = near;
  for (const [i, c] of dots.entries()) {
    const d = Math.hypot(c.cx - x, c.cy - y) - c.r;
    if (d < gap) [best, gap] = [i, d];
  }
  return best;
}

// A dot's note from its plain-text lines : the first is the district's name
export function renderDotNote(text) {
  const [name, ...rest] = text.split("\n").map(escapeHtml);
  return `<strong>${name}</strong>${rest.map((line) => `<span>${line}</span>`).join("")}`;
}

// Where a dot's note goes in its box: centred above the dot, within the box's sides. All in px from the box's corner
export function computeNotePlace(dot, boxWidth, note) {
  const left = Math.max(0, Math.min(dot.cx - note.width / 2, boxWidth - note.width));
  return { left, top: dot.cy - note.height - 12 };
}
