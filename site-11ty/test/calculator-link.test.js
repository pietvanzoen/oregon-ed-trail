// The calculator's link (src/assets/calculator-link.js, #568): weights and cap to and from the query string
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encodeQuery, parseQuery } from "../src/assets/calculator-link.js";

const law = { sped: 1, el: 0.5, poverty: 0.25, foster_nd: 0.25, pregnant_parenting: 1, small: 1 };

const settings = (changes = {}, cap = 0.11, povertyCount = "census") => ({
  weights: { ...law, ...changes },
  cap,
  povertyCount,
});

describe("encodeQuery", () => {
  it("writes nothing at current law", () => {
    assert.equal(encodeQuery("", settings(), law), "");
  });
  it("writes only the weights and cap that differ from current law", () => {
    assert.equal(encodeQuery("", settings({ sped: 1.5, small: 2 }, 0.14), law), "?sped=1.5&small=2&cap=14");
    assert.equal(encodeQuery("", settings({}, Infinity), law), "?cap=none");
  });
  it("writes and reads the poverty count when it isn't current law's", () => {
    assert.equal(encodeQuery("", settings({}, 0.11, "sep"), law), "?poverty_count=sep");
    assert.deepEqual(parseQuery("?poverty_count=sep", law), settings({}, 0.11, "sep"));
  });
  it("keeps parameters it doesn't own and drops its own once back at current law", () => {
    assert.equal(encodeQuery("?utm_source=x&sped=2&cap=12&poverty_count=sep", settings(), law), "?utm_source=x");
  });
});

describe("parseQuery", () => {
  it("reads the weights and cap a link carries", () => {
    assert.deepEqual(parseQuery("?sped=1.5&small=2&cap=14", law), {
      weights: { ...law, sped: 1.5, small: 2 },
      cap: 0.14,
      povertyCount: "census",
    });
    assert.equal(parseQuery("?cap=none", law).cap, Infinity);
  });
  it("is null with none of the calculator's parameters, so the form keeps what the browser restored", () => {
    assert.equal(parseQuery("", law), null);
    assert.equal(parseQuery("?utm_source=x", law), null);
  });
  it("ignores values the form wouldn't accept and parameters it doesn't know", () => {
    // small runs 0.5 to 2, the others 0 to 3; the cap is 11 to 20 or none
    const q = "?sped=4&el=abc&poverty=&foster_nd=%20&small=0.4&cap=25&poverty_count=both&utm_source=x&__proto__=1";
    assert.deepEqual(parseQuery(q, law), settings());
    assert.equal(parseQuery("?cap=10", law).cap, 0.11);
    assert.equal(parseQuery("?cap=11.5", law).cap, 0.11);
  });
  it("round-trips with encodeQuery", () => {
    const tried = settings({ el: 0.75, poverty: 0 }, 0.2, "sep");
    assert.deepEqual(parseQuery(encodeQuery("", tried, law), law), tried);
  });
});
