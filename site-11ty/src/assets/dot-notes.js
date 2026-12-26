// pattern: imperative shell
// The note for the dot under the pointer, on hover or tap, in the two charts with a dot per district: the formula
// calculator's (calculator.js) and the strip visual (strip-notes.js).
import { computeNotePlace, findNearestDot } from "./swarm.js";

// box: holds the chart's SVGs and a <p class="dot-note" hidden>, looked up at each move, as the calculator redraws them
export function addDotNotes(box, renderNote) {
  const hide = () => {
    for (const c of box.querySelectorAll("circle.on")) c.classList.remove("on");
    const note = box.querySelector(".dot-note");
    if (note) note.hidden = true;
  };
  const show = (e) => {
    hide();
    const svg = [...box.querySelectorAll("svg")].find((s) => s.getClientRects().length);
    if (!svg) return;
    const plot = svg.getBoundingClientRect();
    const scale = plot.width / svg.viewBox.baseVal.width;
    const circles = [...svg.querySelectorAll("circle")];
    const dots = circles.map((c) => ({
      cx: plot.left + c.cx.baseVal.value * scale,
      cy: plot.top + c.cy.baseVal.value * scale,
      r: c.r.baseVal.value * scale,
    }));
    const i = findNearestDot(dots, e.clientX, e.clientY);
    if (i < 0) return;
    circles[i].classList.add("on");
    const note = box.querySelector(".dot-note");
    note.innerHTML = renderNote(circles[i]);
    note.hidden = false;
    const at = box.getBoundingClientRect();
    const dot = { cx: dots[i].cx - at.left, cy: dots[i].cy - at.top };
    const place = computeNotePlace(dot, at.width, { width: note.offsetWidth, height: note.offsetHeight });
    note.style.left = `${place.left}px`;
    note.style.top = `${place.top}px`;
  };
  box.addEventListener("pointermove", show);
  box.addEventListener("pointerdown", show);
  box.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") hide();
  });
  // Escape hides the note without moving the pointer (WCAG 1.4.13)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  });
  // the dots move when the chart changes width, for example when a phone is turned
  new ResizeObserver(hide).observe(box);
}
