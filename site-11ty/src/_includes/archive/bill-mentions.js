// pattern: functional core
// Bill names in a page's text, "Senate Bill 141 (2025)" or "HB 2767 of 2023", and which session's bill each one means:
// numbers start again every session, so a year after the name decides. page.js links them; tools/check_citations.py
// warns with the same rule. Tested in test/archive-bill-mentions.test.js.

const MENTION = /(?<![\w-])(Senate|House|SB|HB)(?:\s+Bill)?\s+(\d{1,4})(?![\w-])/g;
// "(2025)", "(2025, chapter 386)", "(Oregon Laws 2018, chapter 33)" or "of 2023"; "(2025-27 ...)" is a budget, not a
// session. A version letter can come first: "Senate Bill 141 B (2025)"
const YEAR = /^(?:\s+[A-E])?\s+(?:\((?:Oregon\s+Laws\s+)?|of\s+)(\d{4})(?![\d-])/;

// The text in pieces, each { text } or, for a bill's name, { text, bill: "SB141", year: "2025" or "" }. after: the
// text that follows this one, when a year can be past its end ("<strong>Senate Bill 141</strong> (2025)")
export function parseBillMentions(text, after = "") {
  const pieces = [];
  let from = 0;
  for (const m of text.matchAll(MENTION)) {
    const [name, chamber, number] = m;
    if (/^(Senate|House)$/.test(chamber) !== /\sBill\s/.test(name)) continue; // "House 12", "SB Bill 12"
    const end = m.index + name.length;
    pieces.push({ text: text.slice(from, m.index) });
    pieces.push({
      text: name,
      bill: `${chamber[0]}B${number}`,
      year: (text.slice(end) + after).match(YEAR)?.[1] || "",
    });
    from = end;
  }
  return [...pieces, { text: text.slice(from) }].filter((p) => p.text);
}

// The bill page a name means: { SB141: { 2025: "bill:2025R1-SB141" } } by its year, or for a name without one by the
// only year the page gives that bill. undefined when nothing decides, or that session's bills have no pages here
export function findBillId(billIds, { bill, year }, pageYears) {
  const only = pageYears.length === 1 ? pageYears[0] : undefined;
  return billIds[bill]?.[year || only];
}
