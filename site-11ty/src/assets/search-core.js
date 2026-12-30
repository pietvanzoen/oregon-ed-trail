// pattern: functional core
// The search page's logic with no DOM (#486, #487); search.js reads the page and calls these, and the build takes the
// kinds from here (search.11ty.js, finish.js). Tested in test/search-core.test.js.
import { escapeHtml } from "./html.js";

// What search can find: [kind, the filter pill's label, the page id's prefix]. The icon is the kind in lower case.
export const KINDS = [
  ["Guide", "Guides", "guide"],
  ["Topic", "Topics", "topic"],
  ["Person", "People", "person"],
  ["Committee", "Committees", "committee"],
  ["Term", "Terms", "glossary"],
  ["Bill", "Bills", "bill"],
];

// A page's kind, from its id ("glossary:adm" is a Term); list pages and one-off pages ("glossary", "quotes") have none
export function getPageKind(id) {
  const [type, name] = id.split(":");
  return (name !== undefined && KINDS.find(([, , t]) => t === type)?.[0]) || "";
}

// A ?kind= with no filter pill searches every kind
export function toKnownKind(kind, kinds) {
  return kinds.includes(kind) ? kind : "";
}

export function getKind(d) {
  return d.filters.kind?.[0] || "";
}

// total: every result; byKind: Pagefind's own counts, which leave out a kind with none; kinds: each pill's, "" for All
export function countByKind(total, byKind, kinds) {
  return Object.fromEntries(kinds.map((k) => [k, k ? byKind[k] || 0 : total]));
}

const PAGE = 20;
// The page of results from start: where it ends and whether more are left
export function computePage(total, start) {
  const end = Math.min(start + PAGE, total);
  return { end, hasMore: end < total };
}

// label: the filter pill's text ("Topics"), or "" for all kinds
export function formatStatus(n, query, label) {
  return `${n} ${n === 1 ? "result" : "results"} for "${query}"${label ? ` in ${label.toLowerCase()}` : ""}`;
}

// Pagefind's excerpt is escaped text with <mark> around matches; keep only the marks
function toExcerpt(html) {
  return html.replace(/<(?!\/?mark>)[^>]*>/g, "");
}

// href: the result's link, already made right for this page (search.js)
export function renderResult(d, href) {
  const k = getKind(d) || "Page";
  const icon = KINDS.some(([kind]) => kind === k) ? k.toLowerCase() : "topic";
  const line = d.meta.line ? escapeHtml(d.meta.line) : toExcerpt(d.excerpt);
  return (
    `<li class="box result"><p class="result-kind"><svg class="i" aria-hidden="true" focusable="false"><use href="#i-${icon}"/></svg>${escapeHtml(k)}</p>` +
    `<h2><a href="${escapeHtml(href)}">${escapeHtml(d.meta.title)}</a></h2><p class="result-line${d.meta.line ? " muted" : ""}">${line}</p></li>`
  );
}
