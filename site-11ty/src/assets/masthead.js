// pattern: imperative shell
// Masthead. Phones and narrow tablets: the main nav sits behind the Menu button. Everywhere: the search icon opens a panel under
// the masthead (GOV.UK pattern). Wide screens: Guides, Tools and Topics each open a panel, one at a time; it closes on Escape,
// a click elsewhere or when the keyboard focus leaves the nav (W3C's disclosure navigation). Without JavaScript the nav stays
// open, its groups are links to their list pages and the search icon is a link to /search/.
{
  const menuBtn = document.getElementById("menu-button");
  const nav = document.getElementById("menu");
  const link = document.getElementById("search-toggle");
  const panel = document.getElementById("search-panel");
  const field = document.getElementById("q-top");

  // The link becomes a button that opens the panel in place
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = link.id;
  btn.className = link.className;
  btn.setAttribute("aria-controls", "search-panel");
  link.replaceWith(btn);

  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  };
  const tops = [...nav.querySelectorAll(".menu-top")];
  // Opens one group's panel and closes the others; no argument closes them all
  const showPanel = (top) => {
    for (const t of tops) t.setAttribute("aria-expanded", String(t === top));
  };
  const setSearch = (open) => {
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close search" : "Search");
    btn.innerHTML = `<svg class="i" aria-hidden="true" focusable="false"><use href="#i-${open ? "close" : "search"}"/></svg>`;
    panel.hidden = !open;
    if (open) {
      setMenu(false);
      showPanel();
      field.focus();
    }
  };
  setSearch(false);

  menuBtn.addEventListener("click", () => {
    const open = menuBtn.getAttribute("aria-expanded") !== "true";
    setMenu(open);
    if (open) setSearch(false);
  });
  btn.addEventListener("click", () => setSearch(btn.getAttribute("aria-expanded") !== "true"));
  for (const top of tops)
    top.addEventListener("click", () => {
      const open = top.getAttribute("aria-expanded") !== "true";
      showPanel(open ? top : undefined);
      if (open) setSearch(false);
    });
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target)) showPanel();
  });
  // the Back button can show this page again as it was left, so the menu closes before the next one opens
  nav.addEventListener("click", (e) => {
    if (!e.target.closest("a")) return;
    showPanel();
    setMenu(false);
  });
  nav.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget)) showPanel();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const top = tops.find((t) => t.getAttribute("aria-expanded") === "true");
    if (top) {
      showPanel();
      top.focus();
      return;
    }
    if (btn.getAttribute("aria-expanded") === "true") {
      setSearch(false);
      btn.focus();
    } else if (menuBtn.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuBtn.focus();
    }
  });
}
