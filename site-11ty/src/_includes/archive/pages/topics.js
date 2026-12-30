// pattern: functional core
// The topic pages and the /topics/ list.

import { escapeHtml } from "../../../assets/html.js";
import { getMechanisms } from "../bills.js";
import { findOwnStance } from "../data.js";
import { TOPIC_GROUPS } from "../entities.js";
import { formatApAnyDate, formatBothSources } from "../format.js";
import { Page, renderNumberTiles } from "../page.js";
import { renderBillRows } from "./bills.js";
import { filterTopicQuotes, renderQuotes } from "./quotes.js";

const SHOWN_BILLS = 10; // as many as Related pages shows

// A topic's bills; past SHOWN_BILLS, the older ones go behind "See N more bills"
export function renderTopicBills(ctx, bills) {
  const more = bills.slice(SHOWN_BILLS);
  return (
    renderBillRows(ctx, bills.slice(0, SHOWN_BILLS)) +
    (more.length
      ? `<details class="read-more"><summary>See ${more.length} more bills</summary>${renderBillRows(ctx, more)}</details>`
      : "")
  );
}

export function buildTopicPages(ctx, pages) {
  const { topicFiles, entities } = ctx;
  for (const f of topicFiles) {
    const e = entities[`topic:${f.slice(0, -3)}`];
    const p = new Page(ctx, `topic:${f.slice(0, -3)}`, e.url, e.title);
    p.summaryHtml = e.summary && p.render(e.summary, `topics/${f}`); // before the body: the summary comes first on the page
    // the generated positions, quotes and bills go after Our analysis, as their own cards. The quotes and the bills'
    // rows go in after the rendering, so that their links don't count as the first mention of a person or bill
    const bills = filterTopicBills(ctx, e.mechanisms);
    const quotes = filterTopicQuotes(ctx.quotes, e.mechanisms);
    const cards = [
      renderPositionsMarkdown(ctx, e.mechanisms),
      quotes.length ? "## What they've said {#quotes}\n\n<!--quotes-->\n" : "",
      bills.length ? "## Bills {#bills}\n\n<!--bills-->\n" : "",
    ];
    const text = addCardsMarkdown(e.text, cards.filter(Boolean).join("\n"));
    p.body = p
      .render(renderNumberTiles(text), `topics/${f}`)
      .replace("<!--quotes-->", () => renderQuotes(p, quotes))
      .replace("<!--bills-->", () => renderTopicBills(ctx, bills));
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
  const groups = Object.entries(TOPIC_GROUPS)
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
  topicsPage.body = `<p>One subject at a time, in depth, with sources.</p>${groups}`;
  topicsPage.sourceFile = "analysis/topics";
  Object.assign(topicsPage, {
    seo: "Oregon K-12 funding topics",
    description:
      "Cited explainers on Oregon school funding: the State School Fund formula, the Quality Education Model, the school reserve, online charters, results and more.",
  });
  pages.push(topicsPage);
}

// "Positions on record": the positions.csv and proposals.csv rows on the page's mechanisms, newest first, each tagged
// with its kind and mechanisms (adr/20261220-1241-topic-positions-from-the-csvs.md)
export function renderPositionsMarkdown({ people, positions, proposals, mechanisms }, mechIds) {
  const ids = new Set(people.map((r) => r.id));
  const list = (v) => v.split(/;\s*/).filter(Boolean);
  const on = (r) => list(r.mechanisms).some((m) => mechIds.includes(m));
  const who = (names) =>
    list(names)
      .map((n) => (ids.has(n) ? `[[${n}]]` : escapeHtml(n)))
      .join(", ");
  const props = proposals.filter(on).map((r) => ({ r, own: findOwnStance(positions, r) }));
  const merged = new Set(props.map((x) => x.own));
  const rows = [
    ...props.map(({ r, own }) => ({
      kind: "Proposal",
      r,
      who: r.proposed_by,
      text: own ? own.stance : r.proposal + (r.amount ? ` (${r.amount})` : ""),
      source: own ? formatBothSources(r.source, own.source) : r.source,
    })),
    ...positions
      .filter((r) => on(r) && !merged.has(r))
      .map((r) => ({ kind: "Stance", r, who: r.actor, text: r.stance, source: r.source })),
  ].sort((a, b) => b.r.date.localeCompare(a.r.date)); // a proposal before stances of the same day
  if (!rows.length) return "";
  const name = (m) => escapeHtml(mechanisms.find((x) => x.id === m)?.name || m);
  const tags = (x) =>
    `<span class="pos-tags"><span class="pos-tag pos-tag-${x.kind.toLowerCase()}">${x.kind}</span> ${list(
      x.r.mechanisms,
    )
      .map((m) => `<span class="pos-tag">${name(m)}</span>`)
      .join(" ")}<span class="vh">: </span></span>`;
  const line = (x) => `- ${tags(x)}${who(x.who)}, ${formatApAnyDate(x.r.date)}: ${toSentence(x.text)} ${x.source}`;
  return `## Positions on record {#positions}\n\n${rows.map(line).join("\n")}\n`;
}

// The tracked bills on the page's mechanisms (bill_notes.csv)
export function filterTopicBills({ tracked, billNotes }, mechIds) {
  return tracked.filter(({ session, b }) => getMechanisms(billNotes, session, b).some((m) => mechIds.includes(m)));
}

// The cards go before What the sources say, or at the end of a page without that section
export function addCardsMarkdown(text, pos) {
  if (!pos) return text;
  const at = text.search(/^## What the sources say/m);
  return at < 0 ? `${text}\n${pos}` : `${text.slice(0, at)}${pos}\n${text.slice(at)}`;
}

function toSentence(t) {
  return escapeHtml(/[.!?]$/.test(t) ? t : `${t}.`);
}
