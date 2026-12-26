// pattern: functional core
// The bills list's filter with no DOM; bills.js reads the page and calls these. Tested in test/bill-filter-core.test.js.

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

export function formatShowAll(n, open) {
  return open ? "Show fewer" : `Show all ${n}`;
}
