// pattern: functional core
// The calculator's link (#568): the weights and special education cap in the query string, so a calculation can be
// shared or bookmarked. Only values that differ from current law are written; on reading, a value the form wouldn't
// accept, or a parameter the calculator doesn't use, is ignored.

import { formatCapValue, readCap, readWeights } from "./calculator-results.js";
import { KEYS, LAW_CAP } from "./ssf-formula.js";

// the cap box's choices: 11% to 20%, then no cap
export const CAP_VALUES = [...Array.from({ length: 10 }, (_, i) => String(11 + i)), "none"];

// search: location.search; the parameters the calculator doesn't use stay as they are
/** @param {string} search @param {Record<string, number>} weights @param {number} cap @param {Record<string, number>} law */
export function encodeQuery(search, weights, cap, law) {
  const query = new URLSearchParams(search);
  for (const k of KEYS) {
    if (weights[k] === law[k]) query.delete(k);
    else query.set(k, String(weights[k]));
  }
  if (cap === LAW_CAP) query.delete("cap");
  else query.set("cap", formatCapValue(cap));
  const text = query.toString();
  return text ? `?${text}` : "";
}

/** @param {string} search @param {Record<string, number>} law @returns {{weights: Record<string, number>, cap: number}} */
export function parseQuery(search, law) {
  const query = new URLSearchParams(search);
  // an empty value would read as 0, so it counts as missing
  const values = Object.fromEntries(KEYS.map((k) => [k, query.get(k)?.trim() ? Number(query.get(k)) : Number.NaN]));
  const cap = query.get("cap") ?? "";
  return { weights: readWeights(values, law).weights, cap: CAP_VALUES.includes(cap) ? readCap(cap) : LAW_CAP };
}
