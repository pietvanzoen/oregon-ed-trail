// pattern: imperative shell
// The strip visual's notes on hover or tap. Without JavaScript the browser shows each dot's <title> instead.
import { addDotNotes } from "./dot-notes.js";
import { renderDotNote } from "./swarm.js";

for (const box of document.querySelectorAll(".strip-plot")) {
  // taken out of the page, or the browser would show its own tooltip over the note
  const texts = new Map();
  for (const title of box.querySelectorAll("circle > title")) {
    texts.set(title.parentNode, title.textContent);
    title.remove();
  }
  addDotNotes(box, (circle) => renderDotNote(texts.get(circle)));
}
