// pattern: imperative shell
// The bills list: search, filters and "Show all" (bill-filter-core.js holds the logic). Without JavaScript the filter
// box stays hidden and every bill shows
import { filterBillRows, formatShowAll } from "./bill-filter-core.js";
import { countText } from "./list-core.js";

(() => {
  const SHOWN = 6; // as pages/bills.js
  const box = document.querySelector(".bill-filter");
  if (!box) return;
  const input = box.querySelector("input");
  const count = document.getElementById("bill-n");
  const filters = [...box.querySelectorAll("button")];
  const items = [...document.querySelectorAll(".bill-row")];
  const rows = items.map((li) => ({
    text: li.querySelector(".bill-main").textContent,
    tags: li.dataset.tags.split(" "),
  }));
  const groups = [...document.querySelectorAll(".bill-group")].map((section) => ({
    section,
    items: [...section.querySelectorAll(".bill-row")],
    count: section.querySelector(".bill-count"),
    more: section.querySelector(".bill-more"),
    jump: document.querySelector(`.bill-jump a[href="#${section.id}"]`),
    open: false,
  }));

  function update() {
    const on = filters.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.filter);
    const shown = filterBillRows(rows, input.value, on);
    const hits = new Set(items.filter((_, i) => shown[i]));
    for (const g of groups) {
      const match = g.items.filter((li) => hits.has(li));
      const visible = new Set(g.open ? match : match.slice(0, SHOWN));
      for (const li of g.items) li.hidden = !visible.has(li);
      g.section.hidden = !match.length;
      g.count.textContent = match.length;
      g.jump.parentElement.hidden = !match.length;
      g.jump.querySelector(".bill-n").textContent = match.length;
      if (!g.more) continue;
      g.more.hidden = match.length <= SHOWN;
      const button = g.more.querySelector("button");
      button.textContent = formatShowAll(match.length, g.open);
      button.setAttribute("aria-expanded", g.open);
    }
    count.textContent = countText(hits.size, items.length, input.value.trim() !== "" || on.length > 0);
  }

  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer); // the count is announced once typing pauses, not on every key
    timer = setTimeout(update, 250);
  });
  for (const b of filters)
    b.addEventListener("click", () => {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      update();
    });
  for (const g of groups)
    g.more?.addEventListener("click", (e) => {
      if (!e.target.closest("button")) return;
      g.open = !g.open;
      update();
      if (!g.open) g.more.scrollIntoView({ block: "center" }); // the button, still focused, moved up with the rows it hid
    });
  box.hidden = false;
  update();
})();
