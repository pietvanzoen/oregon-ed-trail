// pattern: functional core
// The header menu: its groups, from the guides, the tools and the topic groups, and its markup. On wide screens each
// group is a button that opens a panel (masthead.js); on phones, behind the Menu button, the panels show in full under
// a heading. Without JavaScript the groups are links to their list pages. Why: adr/20261227-2221-header-menu-dropdowns.md
import { escapeHtml } from "../assets/html.js";
import { TOPIC_GROUPS } from "./archive/entities.js";
import { toSlug } from "./archive/format.js";
import { renderIcon } from "./icons.js";

// Every tool, in the menu (`text`) and on /tools/ (`more`)
export const TOOLS = [
  {
    url: "/tools/bills/",
    title: "Bill tracker",
    text: "Where each education bill is, or how it ended.",
    more: "Where each school bill is or how it ended, by session, with a page for every bill.",
  },
  {
    url: "/timeline/",
    title: "Timeline",
    text: "What has happened, and the dates ahead.",
    more: "What has happened and what is scheduled in Oregon school funding, with calendars you can subscribe to.",
  },
  {
    url: "/tools/formula-calculator/",
    title: "Formula calculator",
    text: "Change the formula's weights and see each district's share.",
    more: "Change the State School Fund formula's student weights or special education cap and see each Oregon school district's 2026-27 grant, at the same total.",
  },
];

function buildGuideItem(f, { url, title, menu }) {
  if (!menu) throw new Error(`guides/${f}: front matter needs \`menu:\`, one short line for the header menu`);
  return { url, title, text: menu };
}

export function buildMenu({ guideFiles, entities }) {
  return [
    {
      label: "Guides",
      icon: "guide",
      url: "/guides/",
      lede: "How Oregon school funding works, step by step",
      items: guideFiles.map((f) => buildGuideItem(f, entities[`guide:${f.slice(0, -3)}`])),
    },
    { label: "Tools", icon: "tool", url: "/tools/", lede: "Follow what's changing", items: TOOLS },
    {
      label: "Topics",
      icon: "topic",
      url: "/topics/",
      lede: "Each part of school funding, in depth",
      items: Object.entries(TOPIC_GROUPS).map(([title, text]) => ({ url: `/topics/#${toSlug(title)}`, title, text })),
    },
  ];
}

// "page" on a link to the page itself, "true" on its section
function renderCurrent(page, url, isSection = false) {
  return page === url ? ' aria-current="page"' : isSection ? ' aria-current="true"' : "";
}

function renderGroup({ label, icon, url, lede, items }, page) {
  const inside = [url, ...items.map((x) => x.url)].some((u) => page.startsWith(u));
  const id = `menu-${label.toLowerCase()}`;
  const name = `${renderIcon(icon)}<span>${label}</span>`;
  const links = items
    .map(
      (x) =>
        `<li><a href="${x.url}"${renderCurrent(page, x.url)}><span class="menu-title">${escapeHtml(x.title)}</span><span class="menu-text">${escapeHtml(x.text)}</span></a></li>`,
    )
    .join("");
  return `<li class="menu-group"><button type="button" class="menu-top" aria-expanded="false" aria-controls="${id}"${inside ? ' aria-current="true"' : ""}>${name}${renderIcon("chevron", "i menu-chevron")}</button><a class="menu-head" href="${url}"${renderCurrent(page, url, inside)}>${name}</a><div class="menu-panel" id="${id}"><p class="menu-lede">${escapeHtml(lede)}</p><ul>${links}<li class="menu-all"><a href="${url}"${renderCurrent(page, url)}>All ${label.toLowerCase()}</a></li></ul></div></li>`;
}

export function renderMenu(menu, page = "") {
  const deciding = page.startsWith("/people/");
  return `<nav id="menu" class="topnav" aria-label="Main"><ul>${menu.map((g) => renderGroup(g, page)).join("")}<li><a href="/who-decides/"${renderCurrent(page, "/who-decides/", deciding)}>${renderIcon("person")}<span>Who decides</span></a></li><li class="menu-about"><a href="/about/"${renderCurrent(page, "/about/")}>About this site</a></li></ul></nav>`;
}
