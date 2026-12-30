// pattern: imperative shell
// The bills list: search, filters and "Show all" (bill-filter-core.js holds the logic). Without JavaScript the filter
// box stays hidden and every bill shows
import {
  computeCardView,
  computeGroupView,
  filterBillRows,
  findPick,
  formatBills,
  formatListQuery,
  formatShowAll,
} from "./bill-filter-core.js";
import { countText } from "./list-core.js";

(() => {
  const box = document.querySelector(".bill-filter");
  if (!box) return;
  const input = box.querySelector("input");
  const pick = box.querySelector("select"); // a committee or a sponsor; none on a list with neither
  const count = document.getElementById("bill-n");
  const filters = [...box.querySelectorAll("[data-filter]")];
  const none = box.querySelector(".bill-none");
  const items = [...document.querySelectorAll(".bill-row")];
  const rows = items.map((li) => ({
    // with the sponsors the row only counts
    text: `${li.querySelector(".bill-main").textContent} ${li.querySelector("[data-sponsors]")?.dataset.sponsors || ""}`,
    tags: li.dataset.tags.split(" "),
    lc: Number(li.querySelector("[data-lc]")?.dataset.lc),
  }));
  const groups = [...document.querySelectorAll(".bill-group")].map((section) => ({
    section,
    items: [...section.querySelectorAll(".bill-row")],
    count: section.querySelector(".bill-count"),
    more: section.querySelector(".bill-more"),
    jump: document.querySelector(`.bill-path a[href="#${section.id}"]`),
    open: false,
    shown: 0,
  }));

  // the path's parts: while a filter is on, only the steps with a match show
  const path = document.querySelector(".bill-path");
  const cards = [...path.querySelectorAll("section")].map((card) => ({
    card,
    total: card.querySelector(".bill-total"),
    none: [...card.querySelectorAll(".is-none")],
    groups: groups.filter((g) => card.contains(g.jump)),
  }));

  function update() {
    const on = filters.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.filter);
    if (pick?.value) on.push(pick.value);
    const shown = filterBillRows(rows, input.value, on);
    const hits = new Set(items.filter((_, i) => shown[i]));
    for (const g of groups) {
      const view = computeGroupView(
        g.items.map((li) => hits.has(li)),
        g.open,
      );
      for (const [i, li] of g.items.entries()) {
        li.hidden = view.states[i] === "out";
        li.classList.toggle("bill-over", view.states[i] === "over"); // a class, so print can show them
      }
      g.shown = view.count;
      g.section.hidden = !view.count;
      g.count.textContent = view.count;
      g.jump.parentElement.hidden = !view.count;
      g.jump.querySelector(".bill-n").textContent = view.count;
      if (!g.more) continue;
      g.more.hidden = !view.hasMore;
      const button = g.more.querySelector("button");
      button.textContent = formatShowAll(view.count, g.open);
      button.setAttribute("aria-expanded", g.open);
    }
    const filtered = input.value.trim() !== "" || on.length > 0;
    for (const c of cards) {
      const view = computeCardView(
        c.groups.map((g) => g.shown),
        filtered,
      );
      c.card.hidden = view.hidden;
      c.total.textContent = formatBills(view.count);
      for (const li of c.none) li.hidden = filtered;
    }
    none.hidden = hits.size > 0;
    path.hidden = !hits.size;
    count.textContent = countText(hits.size, items.length, filtered);
  }

  // the address keeps ?show= only while its filter is the reader's choice, and always the menu's choice, so a copied
  // section link opens what they see
  const linked = location.search;
  let show = filters.find((b) => b.dataset.filter === new URLSearchParams(linked).get("show"))?.dataset.filter;
  function setAddress() {
    const query = formatListQuery(show, pick?.value);
    history.replaceState(null, "", location.pathname + query + location.hash);
  }
  function dropShow() {
    show = "";
    setAddress();
  }
  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer); // the count is announced once typing pauses, not on every key
    timer = setTimeout(update, 250);
  });
  for (const b of filters)
    b.addEventListener("click", () => {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      dropShow();
      update();
    });
  pick?.addEventListener("change", () => {
    setAddress();
    update();
  });
  none.querySelector("button").addEventListener("click", () => {
    input.value = "";
    if (pick) pick.value = "";
    for (const b of filters) b.setAttribute("aria-pressed", "false");
    dropShow();
    update();
    input.focus(); // the button is hidden again
  });
  for (const g of groups)
    g.more?.addEventListener("click", (e) => {
      if (!e.target.closest("button")) return;
      g.open = !g.open;
      update();
      if (!g.open) g.more.scrollIntoView({ block: "center" }); // the button, still focused, moved up with the rows it hid
    });
  // one column: the steps sit closed above the list, not in the side column that would come after it
  const side = path.parentElement;
  const narrow = matchMedia("(max-width:900px)");
  function setPath() {
    if (narrow.matches) box.after(path);
    else side.prepend(path);
    path.querySelector("details").open = !narrow.matches;
    path.classList.add("is-placed");
  }
  narrow.addEventListener("change", setPath);
  setPath();

  // a link from the sessions page can turn a filter on: ?show=funding
  filters.find((b) => b.dataset.filter === show)?.setAttribute("aria-pressed", "true");
  // and a shared link can make the menu's choice: ?sponsor=ruiz, unless this list has none of their bills
  const chosen =
    pick &&
    findPick(
      linked,
      Array.from(pick.options, (o) => o.value),
    );
  if (chosen) pick.value = chosen; // else what the browser kept
  box.hidden = false;
  update();
})();
