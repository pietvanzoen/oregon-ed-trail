// pattern: functional core
// The bills list's filter with no DOM; bills.js reads the page and calls these. Tested in test/bill-filter-core.test.js.

export const SHOWN = 6; // bills a group shows before "Show all"
const CHAMBERS = ["house", "senate"];

// Whether each row shows. rows: [{ text, tags }]; on: the tags of the filters that are on. Every word must match, and
// every filter, except that House and Senate together mean either
export function filterBillRows(rows, query, on) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const chambers = on.filter((f) => CHAMBERS.includes(f));
  const others = on.filter((f) => !CHAMBERS.includes(f));
  return rows.map(({ text, tags }) => {
    const lower = text.toLowerCase();
    const all = `${lower} ${lower.replace(/\b([hs]b) (?=\d)/g, "$1")}`; // "hb2953" finds "HB 2953"
    return (
      words.every((w) => all.includes(w)) &&
      others.every((f) => tags.includes(f)) &&
      (!chambers.length || chambers.some((f) => tags.includes(f)))
    );
  });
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
