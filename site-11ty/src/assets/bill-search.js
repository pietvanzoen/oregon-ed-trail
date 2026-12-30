// pattern: imperative shell
// The search above a person's or committee's bills (bill-filter-core.js holds the logic). It covers the bills behind
// "Show all" too, and an empty box closes that list again. Without JavaScript the box stays hidden
import { filterBillRows, formatMatches } from "./bill-filter-core.js";

(() => {
  const box = document.querySelector(".bill-filter");
  if (!box) return;
  const input = box.querySelector("input");
  const count = document.getElementById("bill-n");
  const items = [...document.querySelectorAll(".bill-row")];
  const rows = items.map((li) => ({ text: li.querySelector(".bill-main").textContent, tags: [] }));
  const more = items.at(-1).closest("details"); // none when every bill already shows

  function update() {
    const shown = filterBillRows(rows, input.value, []);
    for (const [i, li] of items.entries()) li.hidden = !shown[i];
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
})();
