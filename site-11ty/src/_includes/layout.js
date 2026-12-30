// pattern: functional core
import { escapeHtml } from "../assets/html.js";
import { renderIcon, SPRITE } from "./icons.js";
import { renderMenu } from "./menu.js";
import { CARD, MARK_SVG, toCardPath } from "./og-layout.js";
import { BLOB, CONTACT, NOINDEX, RESEARCH_ISSUES, SITE, TAGLINE } from "./site.js";

const MARK = MARK_SVG.replace("<svg ", '<svg class="mark" aria-hidden="true" ');

// The <title>: only the home title carries the domain (the address people pass on); elsewhere the name reads better aloud
function formatPageTitle(url, name) {
  return url === "/" ? "OregonEdTrail.org: following the money behind Oregon's schools" : `${name} · Oregon Ed Trail`;
}

// Description, robots, canonical and link-preview tags. A noindex page gets no preview card. The home page also names
// the site for Google's site-name display (WebSite structured data)
function renderMetaTags({ url, name, description, noindex }) {
  const desc = escapeHtml(description);
  const card = url && !noindex;
  return [
    description && `<meta name="description" content="${desc}">`,
    noindex && NOINDEX,
    url && `<link rel="canonical" href="${SITE}${url}">\n<meta property="og:url" content="${SITE}${url}">`,
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Oregon Ed Trail">',
    `<meta property="og:title" content="${escapeHtml(name)}">`,
    description && `<meta property="og:description" content="${desc}">`,
    card
      ? `<meta property="og:image" content="${SITE}${toCardPath(url)}">
<meta property="og:image:width" content="${CARD.width}">
<meta property="og:image:height" content="${CARD.height}">
<meta property="og:image:alt" content="${escapeHtml(`Oregon Ed Trail: ${url === "/" ? TAGLINE : name}`)}">
<meta name="twitter:card" content="summary_large_image">`
      : '<meta name="twitter:card" content="summary">',
    url === "/" &&
      `<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Oregon Ed Trail","alternateName":"OregonEdTrail.org","url":"${SITE}/"}</script>`,
  ]
    .filter(Boolean)
    .join("\n");
}

function renderTrail(crumbs, back) {
  if (back) return `<p class="crumbs back"><a href="${back[1]}">‹ ${escapeHtml(back[0])}</a></p>`;
  if (!crumbs.length) return "";
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([t, u]) => `<li><a href="${u}">${escapeHtml(t)}</a></li>`).join("")}</ol></nav>`;
}

// "Tell us" about one page, in its "About this page" box; the form page reads the address into its form
function renderTellUs(url) {
  if (url === "/feedback/") return "";
  return `<p class="tell-us">Question about this page, or spotted a mistake? <a href="/feedback/?page=${url}">Tell us</a>.</p>`;
}

// search: what the page adds to the search index, { kind, line }, or null to leave it out
function renderMainAttrs(aside, wide, search) {
  return `class="${aside ? "grid" : wide ? "" : "narrow"}"${search ? ` data-pagefind-body data-pagefind-filter="kind:${search.kind}" data-pagefind-meta="line[data-line]" data-line="${escapeHtml(search.line)}"` : ""}`;
}

function renderCopyButton(id) {
  return `<button type="button" class="h-link" id="${id}-copy" aria-label="Copy link to section:" aria-labelledby="${id}-copy ${id}-text">${renderIcon("link")}</button>`;
}

// Runs last, so the build's other steps read plain headings; one that holds a link or button can't be a link too
function renderHeadingLinks(html) {
  const ids = new Set();
  const linked = html.replace(/<(h[23])\b([^>]*? id="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/g, (_, tag, attrs, id, inner) => {
    ids.add(id);
    const [el, href] = /<(a|button)\b/.test(inner) ? ["span", ""] : ["a", ` href="#${id}"`];
    return `<${tag}${attrs} aria-labelledby="${id}-text"><${el} class="h-text" id="${id}-text"${href}>${inner}</${el}>${renderCopyButton(id)}</${tag}>`;
  });
  // what a heading names is read out by its text alone, without the button's name
  return linked.replace(/ aria-labelledby="([^" ]+)"/g, (attr, id) =>
    ids.has(id) ? ` aria-labelledby="${id}-text"` : attr,
  );
}

function renderMasthead(menu, url) {
  return `${SPRITE}
<a class="skip" href="#content">Skip to main content</a>
<header class="masthead">
  <div class="wrap masthead-row">
    <a class="brand" href="/">${MARK}<span><span class="brand-name">Oregon Ed Trail</span><span class="brand-tag">${TAGLINE}</span></span></a>
    <button type="button" id="menu-button" class="menu-button" aria-expanded="false" aria-controls="menu">${renderIcon("chevron")}Menu</button>
    ${renderMenu(menu, url)}
    <span class="mast-divider" aria-hidden="true"></span>
    <a href="/search/" id="search-toggle" class="search-toggle" aria-label="Search">${renderIcon("search")}</a>
  </div>
</header>
<div id="search-panel" class="search-panel" hidden>
  <form class="wrap" role="search" action="/search/" method="get">
    <label for="q-top" class="search-label">Search Oregon Ed Trail</label>
    <div class="search"><input id="q-top" name="q" type="search" autocomplete="off" aria-describedby="q-top-hint"><button type="submit" class="search-go">${renderIcon("search")}<span class="vh">Search</span></button></div>
    <p id="q-top-hint" class="search-hint">Topics, people, terms and bills, for example "PERS" or "Lieber"</p>
  </form>
</div>
`;
}

const FOOT_LINKS = [
  ["About this site", "/about/"],
  ["What's new", "/updates/"],
  ["Research in progress on GitHub", RESEARCH_ISSUES],
  ["Glossary", "/glossary/"],
  ["Sources", "/sources/"],
  ["Charts and diagrams", "/visuals/"],
  ["Formula calculator", "/tools/formula-calculator/"],
  ["Questions or corrections? Tell us", "/feedback/"],
  [`Contact: ${CONTACT}`, `mailto:${CONTACT}`],
  ["Data and code on GitHub", "https://github.com/pietvanzoen/oregon-ed-trail"],
];
function renderChip(kind, name, n) {
  return `<span class="cite cite-${kind}">${renderIcon(name)}${n ? `<span class="cite-n">${n}</span>` : ""}</span>`;
}
const HOW_TO_READ = [
  "Every fact links to where it comes from. Tap or hover a source mark to see it:",
  `${renderChip("src", "doc")} a document, ${renderChip("news", "news")} a news report, ${renderChip("vid", "video")} a recording,`,
  `${renderChip("pps", "archive")} another research archive, ${renderChip("der", "calc")} our own calculation or estimate.`,
  `A number, as in ${renderChip("src", "doc", 2)} or ${renderChip("src", "stack", 3)} (sources of different kinds), means several`,
  "sources, each listed when you open it. Our interpretation is kept apart from what the documents say, in yellow boxes",
  'headed or starting <span class="analysis"><strong>Our analysis</strong></span>.',
].join(" ");

const FOOTER = `<footer class="foot">
  <div class="wrap">
    <nav aria-label="About the site"><ul class="foot-links">${FOOT_LINKS.map(([t, u]) => `<li><a href="${u}">${t}</a></li>`).join("")}</ul></nav>
    <p>${HOW_TO_READ}</p>
    <p class="foot-small">Run by Oregon public school parents. Text and data <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, code MIT, archived documents belong to their publishers (<a href="${BLOB}LICENSE-content.md">terms</a>).</p>
  </div>
</footer>
<div id="card" class="card" role="dialog" aria-modal="false" aria-labelledby="card-kind card-title" hidden>
  <div class="card-handle" aria-hidden="true"></div>
  <p class="card-kind"><svg class="i" aria-hidden="true" focusable="false"><use id="card-icon" href="#i-doc"/></svg><span id="card-kind"></span></p>
  <p class="card-title" id="card-title"></p>
  <div id="card-lines"></div>
  <p class="card-actions"><a id="card-open" class="btn" href="#">Open</a><button type="button" id="card-close" class="btn btn-2">Close</button></p>
  <p class="card-also"><a id="card-also" href="#" hidden></a></p>
</div>
`;

// menu: archive.menu (menu.js). seo: the <title> and link-preview title when it differs from the H1. module: a page script in /assets/, loaded as a module
export function renderLayout({
  url,
  title,
  seo = "",
  crumbs = [],
  back = null,
  description = "",
  hero = "",
  body,
  aside = "",
  meta = "",
  search = null,
  module = "",
  cards,
  wide = false,
  noindex = false,
  menu,
}) {
  const name = seo || title;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(formatPageTitle(url, name))}</title>
${renderMetaTags({ url, name, description, noindex })}
<!-- Umami Cloud page analytics: cookieless, no personal data -->
<script defer src="https://cloud.umami.is/script.js" data-website-id="da03c53e-e3dd-49c6-9802-664629302cd2"></script>
<link rel="icon" href="/assets/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/site.css">
<script>document.documentElement.classList.add("js")</script>
</head>
<body>
${renderMasthead(menu, url)}${hero}
<div class="wrap">
${renderTrail(crumbs, back)}
<main id="content" ${renderMainAttrs(aside, wide, search)}>
  ${hero ? "" : `<h1>${escapeHtml(title)}</h1>`}
  <article>
    ${renderHeadingLinks(body)}
  </article>
  ${aside ? `<div class="side" data-pagefind-ignore>${aside}</div>` : ""}
</main>
${meta ? `<section class="page-meta" aria-labelledby="about-page"><h2 id="about-page">About this page</h2>${renderTellUs(url)}${meta}</section>` : ""}
</div>
${FOOTER}<p class="copy-status" role="status"></p>
<script type="application/json" id="cards">${JSON.stringify(cards).replace(/</g, "\\u003c")}</script>
<script type="module" src="/assets/card.js"></script>
<script src="/assets/masthead.js"></script>
<script src="/assets/heading-links.js"></script>
${module ? `<script type="module" src="/assets/${module}.js"></script>` : ""}
</body>
</html>`;
}
