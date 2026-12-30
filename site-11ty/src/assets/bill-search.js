// pattern: imperative shell
// The search above a person's or committee's bills, and above a legislator's votes (bill-filter-core.js holds the
// logic). It covers the rows behind "Show all" too, and an empty box closes that list again. Without JavaScript the
// box stays hidden
import { filterBillRows, formatMatches } from "./bill-filter-core.js";

function setUp(box) {
  const input = box.querySelector("input");
  const count = box.querySelector(".list-filter-n");
  const items = [...document.querySelectorAll(box.dataset.rows)];
  // a bill's number and summary, whole where the page shortens it; in the votes table, not the vote column
  const getText = (el) =>
    (el.cells ? [...el.cells].slice(0, 2) : [el.querySelector(".bill-main")])
      .map((part) => part.querySelector("[data-full]")?.dataset.full || part.textContent)
      .join(" ");
  const rows = items.map((el) => ({
    text: getText(el),
    tags: [],
    lc: Number(el.querySelector("[data-lc]")?.dataset.lc),
  }));
  const more = items.at(-1).closest("details"); // none when every row already shows
  const tables = new Set(items.map((el) => el.closest(".scroll")).filter(Boolean)); // the focusable box around each table

  function update() {
    const shown = filterBillRows(rows, input.value, []);
    for (const [i, el] of items.entries()) el.hidden = !shown[i];
    for (const table of tables) table.hidden = !table.querySelector("tbody tr:not([hidden])"); // no empty table to tab to
    const filtered = input.value.trim() !== "";
    if (more) {
      more.open = filtered;
      more.querySelector("summary").hidden = filtered;
    }
    count.textContent = formatMatches(shown.filter(Boolean).length, items.length, filtered);
  }

  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer); // the count is announced once typing pauses, not on every key
    timer = setTimeout(update, 250);
  });
  box.hidden = false;
  if (input.value) update(); // the browser kept the search
}

for (const box of document.querySelectorAll(".bill-filter[data-rows]")) setUp(box);
