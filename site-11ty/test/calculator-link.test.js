// The calculator's link (src/assets/calculator-link.js, #568): weights and cap to and from the query string
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encodeQuery, parseQuery } from "../src/assets/calculator-link.js";

const law = { sped: 1, el: 0.5, poverty: 0.25, foster_nd: 0.25, pregnant_parenting: 1, small: 1 };

describe("encodeQuery", () => {
  it("writes nothing at current law", () => {
    assert.equal(encodeQuery("", law, 0.11, law), "");
  });
  it("writes only the weights and cap that differ from current law", () => {
    assert.equal(encodeQuery("", { ...law, sped: 1.5, small: 2 }, 0.14, law), "?sped=1.5&small=2&cap=14");
    assert.equal(encodeQuery("", law, Infinity, law), "?cap=none");
  });
  it("keeps parameters it doesn't own and drops its own once back at current law", () => {
    assert.equal(encodeQuery("?utm_source=x&sped=2&cap=12", law, 0.11, law), "?utm_source=x");
  });
});

describe("parseQuery", () => {
  it("reads the weights and cap a link carries", () => {
    assert.deepEqual(parseQuery("?sped=1.5&small=2&cap=14", law), {
      weights: { ...law, sped: 1.5, small: 2 },
      cap: 0.14,
    });
    assert.equal(parseQuery("?cap=none", law).cap, Infinity);
  });
  it("is null with none of the calculator's parameters, so the form keeps what the browser restored", () => {
    assert.equal(parseQuery("", law), null);
    assert.equal(parseQuery("?utm_source=x", law), null);
  });
  it("ignores values the form wouldn't accept and parameters it doesn't know", () => {
    // small runs 0.5 to 2, the others 0 to 3; the cap is 11 to 20 or none
    const q = "?sped=4&el=abc&poverty=&foster_nd=%20&small=0.4&cap=25&utm_source=x&__proto__=1";
    assert.deepEqual(parseQuery(q, law), { weights: law, cap: 0.11 });
    assert.equal(parseQuery("?cap=10", law).cap, 0.11);
    assert.equal(parseQuery("?cap=11.5", law).cap, 0.11);
  });
  it("round-trips with encodeQuery", () => {
    const weights = { ...law, el: 0.75, poverty: 0 };
    assert.deepEqual(parseQuery(encodeQuery("", weights, 0.2, law), law), { weights, cap: 0.2 });
  });
});
