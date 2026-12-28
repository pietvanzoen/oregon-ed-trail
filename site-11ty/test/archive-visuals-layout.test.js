// The chart layout functions (src/_includes/archive/visuals/layout.js), on hand-worked values (#490).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSankeyLayout,
  buildStripLayout,
  computeLineLabels,
  computeRingAngles,
  computeSpread,
  getTickClass,
  SANKEY,
} from "../src/_includes/archive/visuals/layout.js";

describe("computeRingAngles", () => {
  it("scales a ring to its own sum", () =>
    // 1, 1 and 2 of 4: a quarter, a quarter and a half of 360
    assert.deepEqual(computeRingAngles([1, 1, 2], "f"), [
      { from: 0, to: 90 },
      { from: 90, to: 180 },
      { from: 180, to: 360 },
    ]));
  it("throws on a ring with nothing in it", () =>
    assert.throws(() => computeRingAngles([0, 0], "p.json"), /p\.json: a ring adds up to 0/));
});

describe("getTickClass", () => {
  it("labels every point of a short axis", () => {
    // 4 points: stride 1, every 1, so both middle points show at article width
    assert.deepEqual(
      [0, 1, 2, 3].map((i) => getTickClass(i, 4)),
      ["first", "", "", "last"],
    );
    // 5 points: every = ceil(4/3) = 2, so 1 and 3 need the wider plot
    assert.deepEqual(
      [0, 1, 2, 3, 4].map((i) => getTickClass(i, 5)),
      ["first", "minor", "", "minor", "last"],
    );
  });
  it("labels every third point between the ends of a 10-point axis, the rest at article width only", () =>
    // 10 points: stride ceil(9/12) = 1, every = 1 * ceil(9/3/1) = 3; 3 and 6 show, 2, 4, 5 and 7 are minor;
    // 1 and 8 sit under 1.5 strides from an end
    assert.deepEqual(
      [...Array(10).keys()].map((i) => getTickClass(i, 10)),
      ["first", "tick", "minor", "", "minor", "minor", "", "minor", "tick", "last"],
    ));
});

describe("computeSpread", () => {
  it("pushes labels apart by half of each height plus 4 and keeps the last above max", () =>
    // 10, 12 and 240, each 13 tall, so 13 + 4 = 17 apart: 12 moves to 27; 240 stays at max 240
    assert.deepEqual(
      computeSpread(
        [12, 10, 240].map((y) => ({ y, h: 13 })),
        240,
      ).map((x) => x.y),
      [10, 27, 240],
    ));
  it("leaves its input as it was", () => {
    const items = [
      { y: 5, h: 6 },
      { y: 1, h: 6 },
    ];
    computeSpread(items, 100);
    assert.deepEqual(items, [
      { y: 5, h: 6 },
      { y: 1, h: 6 },
    ]);
  });
});

describe("computeLineLabels", () => {
  it("puts each end label at its last point, in px, and pushes overlapping ones apart", () => {
    // a 200px plot; series A ends at 50% (100px), B at 52% (104px). Each one-line name is 2 lines with its value,
    // 32px tall, so they must sit (32 + 32) / 2 + 4 = 36px apart: B moves to 136
    const { ends } = computeLineLabels(
      [
        [10, 50],
        [20, 52],
      ],
      ["A", "B"],
      200,
    );
    assert.deepEqual(
      ends.map(({ j, i, y }) => [j, i, y]),
      [
        [0, 1, 100],
        [1, 1, 136],
      ],
    );
  });
  // start labels in a 200px plot; a label above its point has the point's y, one below it 28px more
  const getStarts = (firsts) =>
    computeLineLabels(
      firsts.map((y) => [y / 2, 50]),
      firsts.map(() => "A"),
      200,
    ).starts.map(({ j, y }) => [j, y]);
  it("starts at the first point after a gap", () =>
    assert.deepEqual(
      computeLineLabels([[null, 30]], ["A"], 200).starts.map(({ i, y }) => [i, y]),
      [[1, 60]],
    ));
  it("puts a start label below its point where above would cover another line's first point", () =>
    // B's label above 50 would span 28 to 44, over A's dot at 40 (36 to 44); below, it spans 56 to 72
    assert.deepEqual(getStarts([40, 50]), [
      [0, 40],
      [1, 78],
    ]));
  it("moves the next label down too when the one above it took its place", () =>
    // B goes below 88 (94 to 110) because of A's dot at 66; C's label above 118 (96 to 112) would hit it, so C goes
    // below as well (124 to 140); D's above 176 (154 to 170) is clear
    assert.deepEqual(getStarts([66, 88, 118, 176]), [
      [0, 66],
      [1, 116],
      [2, 146],
      [3, 176],
    ]));
  it("ignores a label too far along the axis to touch", () =>
    // B starts at the last of 3 points, half the plot or more from A's label: both go above their points (190 and 192)
    assert.deepEqual(
      computeLineLabels(
        [
          [95, 50, 50],
          [null, null, 96],
        ],
        ["A", "B"],
        200,
      ).starts.map(({ j, y }) => [j, y]),
      [
        [0, 190],
        [1, 192],
      ],
    ));
  it("clears a line that is already running where another starts", () =>
    // A passes 80 where B starts at 84: above B (62 to 78) would cover A's dot (76 to 84), so B goes below, at 84 + 28
    assert.deepEqual(
      computeLineLabels(
        [
          [10, 40, 40],
          [null, 42, 42],
        ],
        ["A", "B"],
        200,
      ).starts.map(({ j, y }) => [j, y]),
      [
        [0, 20],
        [1, 112],
      ],
    ));
  it("drops a start label with no room above or below", () => {
    // B at 190: A's dot at 170 is in the way above, and below it would end at 212, past the plot's 200
    assert.deepEqual(getStarts([170, 190]), [[0, 170]]);
    // B at 46: A's dot (40) is in the way above and C's (54) below; C goes below its own point
    assert.deepEqual(getStarts([40, 46, 54]), [
      [0, 40],
      [2, 82],
    ]);
  });
});

describe("buildSankeyLayout", () => {
  // two sources of 10 and 20 into M, which sends 30 to Z
  const nodes = [
    { id: "a", col: 0 },
    { id: "b", col: 0 },
    { id: "m", col: 1 },
    { id: "z", col: 2 },
  ];
  const links = [
    { from: "a", to: "m", n: 10 },
    { from: "b", to: "m", n: 20 },
    { from: "m", to: "z", n: 30 },
  ];
  const { nodes: out, bands, H } = buildSankeyLayout(nodes, links);
  const { W, LW, RW, NW, GAP, PLOT, TOP } = SANKEY;
  // the tightest column is the first: (480 - 40) / 30 px per unit
  const k = (PLOT - GAP) / 30;
  it("sizes each node by its amount, on one scale", () =>
    assert.deepEqual(
      out.map((x) => +x.h.toFixed(6)),
      [10 * k, 20 * k, 30 * k, 30 * k].map((h) => +h.toFixed(6)),
    ));
  it("places columns evenly between the label margins", () =>
    assert.deepEqual(
      out.map((x) => x.x),
      [LW, LW, LW + (W - LW - RW - NW) / 2, W - RW - NW],
    ));
  it("starts a node level with its first incoming band, and stacks a column GAP apart", () => {
    assert.equal(out[0].y, TOP);
    assert.equal(out[1].y, TOP + 10 * k + GAP);
    assert.equal(out[2].y, TOP); // M's first band leaves A at A's top
    assert.equal(H, Math.max(...out.map((x) => x.y + x.h)) + TOP + 16);
  });
  it("puts the first column's labels left, a node money passes through above, the rest right", () =>
    assert.deepEqual(
      out.map((x) => x.side),
      ["left", "left", "mid", "right"],
    ));
  it("draws each band from the right edge of its source to its target, as wide as its amount", () =>
    assert.deepEqual(
      bands.map((b) => [b.from, b.x1, b.x2, +b.w.toFixed(6)]),
      [
        ["a", LW + NW, out[2].x, +(10 * k).toFixed(6)],
        ["b", LW + NW, out[2].x, +(20 * k).toFixed(6)],
        ["m", out[2].x + NW, out[3].x, +(30 * k).toFixed(6)],
      ],
    ));
});

describe("buildStripLayout", () => {
  const d = (value, students) => ({ value, students });
  // 20 districts: 95% of the way through the sorted list is the 19th value, $28,000. The step is the round number
  // at or above (28,000 - 11,000) / 4 = 4,250, so $5,000: the scale runs from $10,000 to $30,000
  const list = [...Array.from({ length: 18 }, (_, i) => d(11000 + i * 500, 100)), d(28000, 10), d(90000, 1)];
  const at = buildStripLayout(list, 14000, 640);
  it("rounds the scale out to steps, and fits all but the last 5% of districts", () => {
    assert.deepEqual([at.from, at.to], [10000, 30000]);
    assert.deepEqual(
      at.ticks.map((t) => t.value),
      [10000, 15000, 20000, 25000, 30000],
    );
  });
  it("places a value along the scale in proportion", () => {
    // 12px margins on 640: $10,000 at 12, $30,000 at 628, so $20,000 is halfway at 320
    assert.deepEqual(
      at.ticks.map((t) => t.x),
      [12, 166, 320, 474, 628],
    );
    assert.ok(Math.abs(at.average - (12 + (4000 / 20000) * 616)) < 1e-9);
  });
  it("puts a value past the end on the edge and marks it", () => {
    const past = at.placed.filter((x) => x.past);
    assert.deepEqual(
      past.map((x) => [x.d.value, x.cx]),
      [[90000, 628]],
    );
  });
  it("drops every other label on a narrow plot when there are more than four", () => {
    assert.deepEqual(
      buildStripLayout(list, 14000, 320).ticks.map((t) => t.label),
      [true, false, true, false, true],
    );
    // 11,000 to 28,000 and 40,000: the 95% value is $40,000, so the step is (40,000 - 11,000) / 4 = 7,250 -> 10,000
    const four = buildStripLayout([...list.slice(0, 18), d(40000, 10), d(90000, 1)], 14000, 320);
    assert.deepEqual(
      four.ticks.map((t) => [t.value, t.label]),
      [
        [10000, true],
        [20000, true],
        [30000, true],
        [40000, true],
      ],
    );
  });
});
