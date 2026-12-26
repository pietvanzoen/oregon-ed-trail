// The dot packing the calculator's chart and the strip visual share (src/assets/swarm.js), on hand-worked dots.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSwarm, computeQuantile, findNearestDot, renderDotNote } from "../src/assets/swarm.js";

describe("computeQuantile", () => {
  it("takes the value that fraction of the way through the sorted list", () => {
    assert.equal(computeQuantile([30, 10, 20], 0.5), 20);
    assert.equal(computeQuantile([30, 10, 20], 1), 30);
    assert.equal(computeQuantile([], 0.5), 0);
  });
});

describe("buildSwarm", () => {
  // radius: 2.5 + sqrt(weight / largest) x size, so 100 gives 2.5 + 22 and 25 gives 2.5 + 11
  const dots = (...list) => list.map(([cx, weight]) => ({ cx, weight }));
  it("places the biggest dot first, on the middle line, with an area that grows with its weight", () => {
    const { placed } = buildSwarm(dots([50, 25], [200, 100]));
    assert.deepEqual(
      placed.map((d) => [d.cx, d.cy, d.r]),
      [
        [200, 0, 24.5],
        [50, 0, 13.5],
      ],
    );
  });
  it("stacks dots that would overlap, letting them touch by a quarter of the smaller one's radius", () => {
    const { placed, half } = buildSwarm(dots([100, 100], [100, 25]));
    // 24.5 + 13.5 - 13.5 / 4 = 34.625 between the centres
    assert.equal(Math.abs(placed[1].cy), 34.625);
    assert.equal(half, 110); // never less than the usual half height
  });
  it("leaves every dot on the middle line when flat", () => {
    const { placed } = buildSwarm(dots([100, 100], [100, 25]), { flat: true });
    assert.deepEqual(
      placed.map((d) => d.cy),
      [0, 0],
    );
  });
  it("shrinks the dots of a tall stack, and makes the plot as tall as what's left", () => {
    const { placed, half } = buildSwarm(dots(...Array.from({ length: 30 }, () => [100, 100])));
    assert.ok(placed[0].r < 24.5, String(placed[0].r));
    assert.ok(placed.every((d) => Math.abs(d.cy) + d.r <= half + 1e-9));
  });
  it("starts smaller on a narrow plot", () => {
    const { placed, half } = buildSwarm(dots([100, 100]), { narrow: true });
    assert.equal(placed[0].r, 16.5); // 2.5 + 14
    assert.equal(half, 80);
  });
});

describe("findNearestDot", () => {
  // a pointer at (10, 0): A (r 2) is 10 away, B (r 3) is 4 away; a dot of r 35 at (40, 0) is 30 away, but holds it
  const dots = [
    { cx: 0, cy: 0, r: 2 },
    { cx: 14, cy: 0, r: 3 },
  ];
  it("takes the nearest dot within 16px", () => assert.equal(findNearestDot(dots, 10, 0), 1));
  it("finds none further than 16px", () => assert.equal(findNearestDot(dots, 100, 100), -1));
  it("takes a big dot the pointer is inside, past 16px", () =>
    assert.equal(findNearestDot([{ cx: 40, cy: 0, r: 35 }], 10, 0), 0));
});

describe("renderDotNote", () => {
  it("sets the first line in bold and each other line under it, escaped", () =>
    assert.equal(
      renderDotNote("A & B SD 1\nLane County\nStudents: 5"),
      "<strong>A &#38; B SD 1</strong><span>Lane County</span><span>Students: 5</span>",
    ));
});
