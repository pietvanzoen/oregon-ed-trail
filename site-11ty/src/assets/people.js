// pattern: imperative shell
// Who decides: the switch between the two views, and the legislators' search and filters (bill-filter-core.js holds the
// logic). Without JavaScript the controls stay hidden and both views show
import { filterPeopleRows } from "./bill-filter-core.js";
import { countText } from "./list-core.js";

(() => {
  const views = [...document.querySelectorAll("[data-view]")];
  if (!views.length) return;
  const box = document.querySelector(".person-filter");
  const input = box.querySelector("input");
  const count = document.getElementById("person-n");
  const filters = [...box.querySelectorAll("[data-filter]")];
  const all = document.getElementById("view-all");
  const items = [...all.querySelectorAll(".person-row")];
  const rows = items.map((li) => ({ text: li.textContent, tags: li.dataset.tags.split(" ") }));

  function showView(view) {
    for (const b of views) {
      const on = b.dataset.view === view;
      b.setAttribute("aria-pressed", on);
      document.getElementById(`view-${b.dataset.view}`).hidden = !on;
    }
  }

  function update() {
    const on = filters.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.filter);
    const shown = filterPeopleRows(rows, input.value, on);
    for (const [i, li] of items.entries()) li.hidden = !shown[i];
    for (const group of all.querySelectorAll(".person-group")) {
      const n = items.filter((li, i) => shown[i] && group.contains(li)).length;
      group.hidden = !n;
      group.querySelector(".bill-count").textContent = n;
    }
    count.textContent = countText(
      shown.filter(Boolean).length,
      items.length,
      input.value.trim() !== "" || on.length > 0,
    );
  }

  for (const b of views)
    b.addEventListener("click", () => {
      showView(b.dataset.view);
      // the address keeps the view, so Back from a person's page returns to it
      history.replaceState(null, "", b.dataset.view === "all" ? "#all" : location.pathname);
    });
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
  document.querySelector(".person-views").hidden = false;
  box.hidden = false;
  // a copied link to one of the legislators' groups opens the view that holds it
  function showHash() {
    const group = document.getElementById(location.hash.slice(1));
    showView(location.hash === "#all" || all.contains(group) ? "all" : "who");
    group?.scrollIntoView(); // the view hidden above it moved it
  }
  addEventListener("hashchange", showHash);
  showHash();
  if (input.value) update(); // the browser kept the search
})();
