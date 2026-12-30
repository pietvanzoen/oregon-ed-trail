// pattern: functional core
// The calculator's link (#568): the weights, special education cap and poverty count in the query string, so a calculation can be
// shared or bookmarked. Only values that differ from current law are written; on reading, a value the form wouldn't
// accept, or a parameter the calculator doesn't use, is ignored.

import { CAP_VALUES, formatCapValue, readCap, readWeights } from "./calculator-results.js";
import { KEYS, LAW_CAP, POVERTY_COUNTS } from "./ssf-formula.js";

// search: location.search; the parameters the calculator doesn't use stay as they are
/** @typedef {{weights: Record<string, number>, cap: number, povertyCount: string}} Settings */
/** @param {string} search @param {Settings} settings @param {Record<string, number>} law */
export function encodeQuery(search, { weights, cap, povertyCount }, law) {
  const query = new URLSearchParams(search);
  for (const k of KEYS) {
    if (weights[k] === law[k]) query.delete(k);
    else query.set(k, String(weights[k]));
  }
  if (cap === LAW_CAP) query.delete("cap");
  else query.set("cap", formatCapValue(cap));
  if (povertyCount === "census") query.delete("poverty_count");
  else query.set("poverty_count", povertyCount);
  const text = query.toString();
  return text ? `?${text}` : "";
}

// null when the query has none of the calculator's parameters
/** @param {string} search @param {Record<string, number>} law @returns {Settings | null} */
export function parseQuery(search, law) {
  const query = new URLSearchParams(search);
  if (![...KEYS, "cap", "poverty_count"].some((k) => query.has(k))) return null;
  // an empty value would read as 0, so it counts as missing
  const values = Object.fromEntries(KEYS.map((k) => [k, query.get(k)?.trim() ? Number(query.get(k)) : Number.NaN]));
  const cap = query.get("cap") ?? "";
  const count = query.get("poverty_count") ?? "";
  return {
    weights: readWeights(values, law).weights,
    cap: CAP_VALUES.includes(cap) ? readCap(cap) : LAW_CAP,
    povertyCount: POVERTY_COUNTS.includes(count) ? count : "census",
  };
}
