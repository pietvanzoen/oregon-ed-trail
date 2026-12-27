// pattern: imperative shell
import { computePage, countByKind, formatStatus, renderResult, toKnownKind } from "./search-core.js";

// Search results from Pagefind's index, in the site's own markup. Each result's text is a separate file, so they load a
// page at a time: a common word matches hundreds of bills.
{
  // biome-ignore lint/style/useNamingConvention: $ is the usual shorthand for a DOM lookup
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const query = (params.get("q") || "").trim();
  const links = [...$("search-filters").querySelectorAll("a")];
  const kinds = links.map((a) => a.dataset.kind);
  let kind = toKnownKind(params.get("kind"), kinds);
  let request = 0; // a filter chosen while another's results load wins
  // The hosted preview serves files, not folders, so its links end in index.html (see eleventy.config.js)
  const preview = location.pathname.endsWith("/index.html");
  const root = new URL("../", location.href);
  const href = (url) => new URL(url.replace(/^\//, "") + (preview && url.endsWith("/") ? "index.html" : ""), root).href;

  $("q-page").value = query;
  if (query) {
    document.querySelector("h1").textContent = `Search results for "${query}"`;
    document.title = `Search results for "${query}" · Oregon Ed Trail`;
    loadResults().catch(showError);
  }

  function showError(e) {
    console.error(e);
    $("search-status").textContent = "Search isn't working right now. Try again later.";
  }

  async function loadResults() {
    $("search-status").textContent = "Searching…";
    const pagefind = await import(new URL("../pagefind/pagefind.js", location.href).href);
    await pagefind.init();
    await pagefind.filters(); // Pagefind counts the results per kind only once this has loaded
    const all = await pagefind.search(query);
    const counts = countByKind(all.results.length, all.filters.kind || {}, kinds);
    for (const a of links) {
      const k = a.dataset.kind;
      a.querySelector(".count").textContent = counts[k];
      const p = new URLSearchParams({ q: query });
      if (k) p.set("kind", k);
      a.href = `${location.pathname}?${p}`;
      a.addEventListener("click", (e) => {
        e.preventDefault();
        kind = k;
        history.replaceState(null, "", a.href);
        showKind(pagefind, all).catch(showError);
      });
    }
    $("search-filters").hidden = false;
    await showKind(pagefind, all);
  }

  async function readDocs(results, start) {
    const { end, hasMore } = computePage(results.length, start);
    const docs = await Promise.all(results.slice(start, end).map((r) => r.data()));
    return { html: docs.map((d) => renderResult(d, href(d.url))).join(""), end, hasMore };
  }

  async function showKind(pagefind, all) {
    request += 1;
    const mine = request;
    const list = $("search-results");
    const more = $("search-more");
    for (const a of links)
      a.dataset.kind === kind ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    const label = kind ? links.find((a) => a.dataset.kind === kind).firstChild.textContent.trim() : "";
    list.innerHTML = ""; // so a failed load leaves no other filter's results
    more.hidden = true;
    const { results } = kind ? await pagefind.search(query, { filters: { kind } }) : all;
    let start = 0;
    let loading = false;
    const addPage = async () => {
      if (loading) return; // a second press before the first page arrives
      loading = true;
      try {
        const page = await readDocs(results, start);
        if (mine !== request) return;
        list.insertAdjacentHTML("beforeend", page.html);
        more.hidden = !page.hasMore;
        $("search-status").textContent = formatStatus(results.length, query, label);
        if (start) list.children[start].querySelector("a").focus(); // the button moves down or goes away
        start = page.end;
      } finally {
        loading = false;
      }
    };
    more.querySelector("button").onclick = () => addPage().catch(showError);
    await addPage();
    if (mine === request) $("search-none").hidden = results.length > 0;
  }
}
