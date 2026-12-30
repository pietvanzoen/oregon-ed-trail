// pattern: functional core
// What people said, from quotes_all.jsonl: the lists of quotes on people, topic and bill pages, and the /quotes/ page.

import { escapeHtml } from "../../../assets/html.js";
import { formatApAnyDate } from "../format.js";
import { Page } from "../page.js";

export const QUOTES_FILE = "people/quotes_all.jsonl";
const SHOWN = 3; // quotes shown before "Show all"

// Who said it: a person's id, or a committee's code for what a committee wrote
export function getSpeaker({ people, committees }, id) {
  const person = people.find((r) => r.id === id);
  if (person) return { ref: `person:${id}`, name: person.name, url: `/people/${id}/` };
  const committee = committees.find((c) => c.code === id);
  if (committee) return { ref: `committee:${id}`, name: committee.short, url: committee.url };
  throw new Error(`analysis/${QUOTES_FILE}: no person or committee ${id}`);
}

export function filterTopicQuotes(quotes, mechIds) {
  return quotes.filter((q) => q.mechanisms.some((m) => mechIds.includes(m)));
}

// Newest first (same date: the later row first), the first three and then the rest behind "Show all". named: whether
// each says whose words they are
export function renderQuotes(p, quotes, { named = true } = {}) {
  const li = quotes
    .toReversed()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((q) => {
      const who = named ? `[[${getSpeaker(p.ctx, q.person).ref}]], ` : "";
      // the point is escaped: "2026. " at the start of a line is a numbered list in Markdown
      const line = p.render(`${who}${formatApAnyDate(q.date)}\\. ${escapeHtml(q.context)} ${q.cite}`, QUOTES_FILE);
      return `<li><blockquote>“${escapeHtml(q.quote)}”</blockquote>${line.replace("<p>", '<p class="who">')}</li>`;
    });
  if (!li.length) return "";
  const renderList = (items) => `<ul class="quote-list">${items.join("")}</ul>`;
  const rest = li.slice(SHOWN);
  return (
    renderList(li.slice(0, SHOWN)) +
    (rest.length
      ? `<details class="read-more"><summary>Show all ${li.length}: the other ${rest.length}</summary>${renderList(rest)}</details>`
      : "")
  );
}

// What they've said: every quote, with a filter by person
export function buildQuotesPage(ctx, pages) {
  const { entities, quotes } = ctx;
  const speakers = [...new Set(quotes.map((q) => q.person))].map((id) => ({ id, ...getSpeaker(ctx, id) }));
  const p = new Page(ctx, "quotes", "/quotes/", "What they've said");
  const cards = quotes.map((q) => {
    const { ref, name, url } = speakers.find((s) => s.id === q.person);
    const more = ref.startsWith("committee:") ? "the committee" : escapeHtml(name.split(" ").at(-1));
    const cite = p.render(q.cite, QUOTES_FILE).replace(/^<p>|<\/p>\n?$/g, "");
    return (
      `<li class="box quote-card" data-person="${q.person}"><blockquote>“${escapeHtml(q.quote)}”</blockquote>` +
      `<p class="who"><strong>${escapeHtml(name)}</strong>, ${escapeHtml(q.role || "")} · ${escapeHtml(q.date)}</p><p class="context">${escapeHtml(q.context || "")} ${cite} · <a href="${url}">More on ${more}</a></p></li>`
    );
  });
  p.body =
    `<p>Exact words from the officials who set Oregon's school funding and its rules: the Governor, the legislators who write the school budget, and state education leaders. Each has its source. Pick a person to filter.</p>` +
    `<div class="filters quote-filter" role="group" aria-label="Filter quotes by person" hidden><ul><li><button type="button" data-person="" aria-pressed="true">Everyone</button></li>` +
    speakers
      .map(
        ({ id, name }) =>
          `<li><button type="button" data-person="${id}" aria-pressed="false">${escapeHtml(name)}</button></li>`,
      )
      .join("") +
    `</ul><p class="list-filter-n" aria-live="polite"></p></div>` +
    `<ul class="quotes">${cards.join("")}</ul>`;
  for (const { ref } of speakers) {
    p.refs.add(ref);
    p.card(ref, entities[ref]);
  }
  Object.assign(p, {
    sourceFile: [`analysis/${QUOTES_FILE}`],
    seo: "What officials have said about Oregon school funding",
    module: "quotes",
    description:
      "Verbatim, dated and cited statements on K-12 funding from Gov. Tina Kotek, the legislators who write the school budget and state education leaders.",
  });
  pages.push(p);
}
