// pattern: functional core
// The topic pages and the /topics/ list.

import { escapeHtml } from "../../../assets/html.js";
import { TOPIC_GROUPS } from "../entities.js";
import { formatApDate, formatApMonth } from "../format.js";
import { Page, renderNumberTiles } from "../page.js";

export function buildTopicPages(ctx, pages) {
  const { topicFiles, entities } = ctx;
  for (const f of topicFiles) {
    const e = entities[`topic:${f.slice(0, -3)}`];
    const p = new Page(ctx, `topic:${f.slice(0, -3)}`, e.url, e.title);
    p.summaryHtml = e.summary && p.render(e.summary, `topics/${f}`); // before the body: the summary comes first on the page
    // the generated positions go after Our analysis, as their own card
    const pos = renderPositionsMarkdown(ctx, e.mechanisms);
    const at = e.text.search(/^## What the sources say/m);
    const text = !pos ? e.text : at < 0 ? `${e.text}\n\n${pos}` : `${e.text.slice(0, at)}${pos}\n${e.text.slice(at)}`;
    p.body = p.render(renderNumberTiles(text), `topics/${f}`);
    Object.assign(p, { summary: e.summary, line: e.summary, seo: e.seo, description: e.description });
    p.sourceFile = `analysis/topics/${f}`;
    const up = entities[e.parent];
    if (up)
      p.crumbs = [
        ["Home", "/"],
        ["Topics", "/topics/"],
        [up.seo || up.title, up.url],
      ];
    pages.push(p);
  }
}

export function buildTopicsListPage(ctx, pages) {
  const { entities, topicOrder } = ctx;
  // Topics: the list the old placeholder home page held, now its own page
  const topicsPage = new Page(ctx, "topics", "/topics/", "Topics");
  topicsPage.body = Object.entries(TOPIC_GROUPS)
    .map(
      ([group, lede]) =>
        `<h2>${escapeHtml(group)}</h2><p class="list-lede">${escapeHtml(lede)}</p><ul class="topic-list box">${topicOrder
          .filter((id) => entities[id].group === group && !entities[id].parent)
          .map((id) => {
            const e = entities[id];
            topicsPage.card(id, e);
            const parts = topicOrder.filter((k) => entities[k].parent === id);
            for (const k of parts) topicsPage.card(k, entities[k]);
            const more = parts.length
              ? `<p class="parts-label" id="${id.slice(6)}-parts">In more depth</p><ul class="parts" aria-labelledby="${id.slice(6)}-parts">${parts
                  .map(
                    (k) =>
                      `<li><a href="${entities[k].url}" data-card="${k}">${escapeHtml(entities[k].title)}</a></li>`,
                  )
                  .join("")}</ul>`
              : "";
            return `<li><a class="list-link" href="${e.url}" data-card="${id}">${escapeHtml(e.title)}</a><p>${escapeHtml(e.lines[0])}</p>${more}</li>`;
          })
          .join("")}</ul>`,
    )
    .join("");
  topicsPage.sourceFile = "analysis/topics";
  Object.assign(topicsPage, {
    seo: "Oregon K-12 funding topics",
    description:
      "Cited explainers on Oregon school funding: the State School Fund formula, the Quality Education Model, the school reserve, online charters, results and more.",
  });
  pages.push(topicsPage);
}

// "Positions on record": the positions.csv and proposals.csv rows on the page's mechanisms, newest first
// (adr/20261220-1241-topic-positions-from-the-csvs.md)
export function renderPositionsMarkdown({ people, positions, proposals }, mechIds) {
  const ids = new Set(people.map((r) => r.id));
  const on = (r) => r.mechanisms.split(/;\s*/).some((m) => mechIds.includes(m));
  const who = (names) =>
    names
      .split(/;\s*/)
      .map((n) => (ids.has(n) ? `[[${n}]]` : escapeHtml(n)))
      .join(", ");
  const rows = [
    ...positions.filter(on).map((r) => ({
      date: r.date,
      line: `${who(r.actor)}, ${formatDate(r.date)}: ${toSentence(r.stance)} ${r.source}`,
    })),
    ...proposals.filter(on).map((r) => ({
      date: r.date,
      line: `${who(r.proposed_by)}, ${formatDate(r.date)}, proposed: ${toSentence(r.proposal + (r.amount ? ` (${r.amount})` : ""))} ${r.source}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  if (!rows.length) return "";
  return `## Positions on record {#positions}\n\n${rows.map((r) => `- ${r.line}`).join("\n")}\n`;
}

// A dated row's date as AP style: "Dec. 1, 2026", "April 2026" or "2026"
function formatDate(d) {
  return d.length === 10 ? formatApDate(d) : d.length === 7 ? formatApMonth(d) : d;
}

function toSentence(t) {
  return escapeHtml(/[.!?]$/.test(t) ? t : `${t}.`);
}
