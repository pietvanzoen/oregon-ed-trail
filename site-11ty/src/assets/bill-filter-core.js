// pattern: functional core
// The bills and legislators lists' filter with no DOM; bills.js, bill-search.js and people.js read the page and call these. Tested in test/bill-filter-core.test.js.

import { countText } from "./list-core.js";

export const SHOWN = 6; // bills a group shows before "Show all"
// Filters that mean "either" when both are on
const EITHER = [
  ["house", "senate"],
  ["dem", "rep"],
];

const DRAFT = /\blc ?0*(\d+)(-\d+)?\b/g; // "LC 779", or "LC0779-1" as the Legislature names its files

// Whether each row shows. rows: [{ text, tags, lc }], lc the number the bill had as a draft, if known; on: the tags of
// the filters that are on. Every word must match, and every filter, except that House and Senate together mean either,
// and so do the two parties. A draft's number matches whole and only after "LC", so "779" still means a bill's number
export function filterBillRows(rows, query, on) {
  const lowerQuery = query.toLowerCase();
  const drafts = [...lowerQuery.matchAll(DRAFT)].map((m) => Number(m[1]));
  const words = lowerQuery.replace(DRAFT, " ").split(/\s+/).filter(Boolean);
  const pairs = EITHER.map((pair) => on.filter((f) => pair.includes(f))).filter((some) => some.length);
  const others = on.filter((f) => !EITHER.flat().includes(f));
  return rows.map(({ text, tags, lc }) => {
    const lower = text.toLowerCase();
    const all = `${lower} ${lower.replace(/\b([hs]b) (?=\d)/g, "$1")}`; // "hb2953" finds "HB 2953"
    return (
      drafts.every((n) => n === lc) &&
      words.every((w) => all.includes(w)) &&
      others.every((f) => tags.includes(f)) &&
      pairs.every((some) => some.some((f) => tags.includes(f)))
    );
  });
}

// The same for people, where a number is a district's whole number: "24" isn't in "2023-24 interim" or "24 bills"
export function filterPeopleRows(rows, query, on) {
  const numbers = query.match(/\b\d+\b/g) || [];
  const shown = filterBillRows(rows, query.replace(/\b\d+\b/g, " "), on);
  return rows.map(({ text }, i) => shown[i] && numbers.every((n) => text.match(/District (\d+)/)?.[1] === n));
}

// One group: each row's state (show, over: past the first six until the group is opened, out: filtered out), how many
// match and whether "Show all" is needed
export function computeGroupView(hits, open) {
  let count = 0;
  const states = hits.map((hit) => {
    if (!hit) return "out";
    count += 1;
    return open || count <= SHOWN ? "show" : "over";
  });
  return { states, count, hasMore: count > SHOWN };
}

// The bills list's address after its path: the filter a link turned on and the menu's choice, such as
// "sponsor=ruiz", if any
export function formatListQuery(show, pick) {
  const on = [show && `show=${show}`, pick].filter(Boolean);
  return on.length ? `?${on.join("&")}` : "";
}

// The menu's value a link chose, "" when the menu has none like it. values: the menu's, such as "sponsor=ruiz"
export function findPick(search, values) {
  const linked = [...new URLSearchParams(search)].map((pair) => pair.join("="));
  return values.find((value) => value && linked.includes(value)) || "";
}

export function formatShowAll(n, open) {
  return open ? "Show fewer" : `Show all ${n}`;
}

// A card of steps: its count, and whether it hides because a filter leaves it none. counts: its groups' counts
export function computeCardView(counts, filtered) {
  const count = counts.reduce((sum, n) => sum + n, 0);
  return { count, hidden: filtered && !count };
}

// The count on a card of steps, such as "29 bills"
export function formatBills(n) {
  return n === 1 ? "1 bill" : `${n} bills`;
}

// What a bill search found, such as "2 of 53 shown"
export function formatMatches(n, total, filtered) {
  return filtered && !n ? "No bills match." : countText(n, total, filtered);
}
