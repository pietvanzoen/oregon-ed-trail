// pattern: functional core
// The search page: the form and empty containers; assets/search.js fills them from Pagefind's index

import { renderIcon } from "./_includes/icons.js";
import { renderLayout } from "./_includes/layout.js";
import { KINDS } from "./assets/search-core.js";

export const data = { permalink: "/search/" };

// Filter pills, in this order. A Documents pill joins them when the archived documents are indexed
const PILLS = [["", "All"], ...KINDS];

export function render({ archive }) {
  const body = `<form class="search search-page" role="search" action="/search/" method="get">
<label class="vh" for="q-page">Search topics, people, terms and bills</label>
<input id="q-page" name="q" type="search" autocomplete="off"><button type="submit" class="search-go">${renderIcon("search")}<span class="vh">Search</span></button>
</form>
<p id="search-status" class="search-status" role="status">Enter a word to search topics, people, terms and bills.</p>
<nav id="search-filters" class="filters" aria-label="Filter results" hidden><ul>${PILLS.map(
    ([k, label]) => `<li><a href="/search/" data-kind="${k}">${label} <span class="count">0</span></a></li>`,
  ).join("")}</ul></nav>
<ol id="search-results" class="results"></ol>
<p id="search-more" class="search-more" hidden><button type="button" class="btn-2">Show more results</button></p>
<div id="search-none" class="box no-results" hidden>
<p>Nothing on this site matches that. Check the spelling, try a shorter word, or browse the <a href="/topics/">topic list</a> and <a href="/who-decides/">Who decides</a>.</p>
</div>
<p class="search-docs">Looking for an original document? Search finds pages on this site. Every archived document is listed on <a href="/sources/">Sources</a>, and each topic lists its own under <strong>What the documents say</strong>.</p>`;
  return renderLayout({
    url: "/search/",
    title: "Search",
    crumbs: [["Home", "/"]],
    body,
    module: "search",
    cards: {},
    noindex: true,
    menu: archive.menu,
  });
}
