// The visual renderers (src/_includes/archive/visuals/), on three-row fixtures with hand-worked figures.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatCalendarDate } from "../src/_includes/archive/visuals/calendar.js";
import { findVisualTags, renderVisual } from "../src/_includes/archive/visuals/index.js";
import { formatFigure, renderNotesBlock, renderVisualText } from "../src/_includes/archive/visuals/rows.js";

const row = (id, value) => ({ id, value, unit: "$M", source: `[SRC:t.pdf p.${id}]` });
const fixture = (...vs) => ({
  dataRows: { "data/t/1": row("1", "10"), "data/t/2": row("2", "20"), "data/t/3": row("3", "30") },
  derived: {},
  entities: {},
  FILE_ENTITY: {},
  visuals: Object.fromEntries(vs.map((v) => [v.id, v])),
});
const bars = (...b) => ({ id: "b", kind: "bars", title: "Bars", column: "value", bars: b });

describe("bars", () => {
  it("lists every bar's value in the text version", () => {
    const v = bars({ label: "A", ref: "data/t/1" }, { label: "B", ref: "data/t/2" }, { label: "C", ref: "data/t/3" });
    const list = renderVisual(fixture(v), "b", true).split('<ul class="viz-fn">')[1];
    for (const t of ["A: $10 million.", "B: $20 million.", "C: $30 million."]) assert.ok(list.includes(t), t);
  });
  it("puts the label on the bar, and the longest bar fills the row", () => {
    const v = bars({ label: "A", ref: "data/t/1" }, { label: "B", ref: "data/t/2" });
    const html = renderVisual(fixture(v), "b", true);
    assert.match(html, /<table class="viz-rows" role="table" aria-label="Bars">/);
    // 10 and 20: the longest is the whole row and the other is half of it
    assert.deepEqual(
      [...html.matchAll(/--size:([\d.]+)/g)].map((m) => m[1]),
      ["0.5000", "1.0000"],
    );
    assert.doesNotMatch(html, /Gridlines/);
  });
  it("keeps table roles, which the CSS display values can drop, in both layouts", () => {
    const parts = [
      { label: "x", ref: "data/t/1" },
      { label: "y", ref: "data/t/2" },
    ];
    for (const bar of [
      { label: "A", ref: "data/t/1" },
      { label: "S", parts },
    ]) {
      const html = renderVisual(fixture(bars(bar)), "b", true);
      const roles = [...html.matchAll(/ role="(\w+)"/g)].map((m) => m[1]);
      const header = ["rowgroup", "row", "columnheader", "columnheader"];
      assert.deepEqual(roles, ["table", ...header, "rowgroup", "row", "rowheader", "cell"]);
    }
  });
  it("drops the unit the unit line gives from the value on show, and keeps it for screen readers", () => {
    const fx = fixture({ ...bars({ label: "A", ref: "data/c/a" }), unit: "students", subtitle: "Students." });
    fx.dataRows["data/c/a"] = { id: "a", value: "2000", unit: "students", source: "[SRC:t.pdf p.9]" };
    assert.match(renderVisual(fx, "b", true), /<td role="cell">2,000<span class="vh"> students<\/span><\/td>/);
    fx.visuals.b.subtitle = "All districts."; // the unit line doesn't name the unit, so the value does
    assert.match(renderVisual(fx, "b", true), /<td role="cell">2,000 students<\/td>/);
  });
  it("sizes a stacked bar from the sum of its parts", () => {
    const v = bars(
      {
        label: "S",
        parts: [
          { label: "x", ref: "data/t/1" },
          { label: "y", ref: "data/t/2" },
        ],
      },
      { label: "B", ref: "data/t/2" },
    );
    // the stack is 10 + 20 = 30, the longest bar, so the scale tops out at 30 and B is 20/30 of it
    const sizes = [...renderVisual(fixture(v), "b", true).matchAll(/--size:([\d.]+)/g)].map((m) => m[1]);
    assert.deepEqual(sizes, ["1.0000", "0.6667"]);
  });
  it("shows a part's share beside its value, and counts from 0, not $0", () => {
    const fx = fixture({ id: "b", kind: "bars", title: "Bars", column: "value", unit: "students" });
    fx.dataRows["data/c/all"] = { id: "all", value: "30", unit: "students", source: "[SRC:t.pdf p.9]" };
    fx.dataRows["data/c/x"] = { id: "x", value: "10", unit: "students", source: "[SRC:t.pdf p.8]" };
    fx.dataRows["data/c/y"] = { id: "y", value: "20", unit: "students", source: "[SRC:t.pdf p.7]" };
    fx.dataRows["data/c/xs"] = { id: "xs", value: "33.3", unit: "percent", source: "[SRC:t.pdf p.6]" };
    const v = {
      ...fx.visuals.b,
      bars: [
        {
          label: "All",
          ref: "data/c/all",
          parts: [
            { label: "x", ref: "data/c/x", share: "data/c/xs" },
            { label: "y", ref: "data/c/y" },
          ],
        },
      ],
    };
    fx.visuals.b = v;
    const html = renderVisual(fx, "b", true);
    assert.match(html, /<span>x: 10 students \(33\.3%\)<\/span>/);
    assert.match(html, /<span>y: 20 students<\/span>/);
    assert.match(html, /Parts: x, 10 students \(33\.3%\); y, 20 students\./);
    assert.match(html, /, from 0\.<\/p>/);
    assert.ok(findVisualTags(fx, v).includes("[SRC:t.pdf p.6]")); // the share's row is a source too
  });
  it("prints a share as a percent whatever its row's unit, and a tiny one as <0.1%", () => {
    const fx = fixture();
    fx.dataRows["data/c/s"] = { id: "s", value: "80", unit: "", source: "[SRC:t.pdf p.5]" };
    fx.dataRows["data/c/z"] = { id: "z", value: "0.0", unit: "percent", source: "[SRC:t.pdf p.4]" };
    const parts = [
      { label: "x", ref: "data/t/1", share: "data/c/s" },
      { label: "y", ref: "data/t/2", share: "data/c/z" },
    ];
    fx.visuals.b = bars({ label: "All", ref: "data/t/3", parts });
    const html = renderVisual(fx, "b", true);
    assert.match(html, /x: \$10 million \(80%\)/);
    assert.match(html, /y: \$20 million \(&#60;0\.1%\)/);
  });
  it("throws on a row that isn't there", () =>
    assert.throws(() => renderVisual(fixture(bars({ label: "A", ref: "data/t/9" })), "b", true), /no row data\/t\/9/));
});

it("breaks a line at a null point", () => {
  const v = {
    id: "l",
    kind: "line",
    title: "Line",
    column: "value",
    x: ["2024", "2025", "2026"],
    series: [{ label: "L", points: ["data/t/1", null, "data/t/3"] }],
  };
  // gridlines every 10 up to 30: 10 sits 2/3 down the plot, 30 at the top; x runs 0 to 1000
  assert.match(renderVisual(fixture(v), "l", true), /<path class="viz-line-s1" d="M0\.0 666\.7M1000\.0 0\.0"\/>/);
});

it("lists table columns in the text version without drawing them", () => {
  const v = {
    id: "l",
    kind: "line",
    title: "Line",
    column: "value",
    unit: "$M",
    x: ["2024", "2025", "2026"],
    series: [{ label: "L", points: ["data/t/1", "data/t/2", "data/t/2"] }],
    table_columns: [{ label: "T", points: [null, "data/t/3", "data/t/1"], gap: "None in 2024." }],
    table_group: "Parts of L",
  };
  const html = renderVisual(fixture(v), "l", true);
  // one path, scaled to the drawn line's 20 (the table column's 30 doesn't stretch the scale)
  assert.equal(html.match(/<path /g).length, 1);
  assert.match(html, /Gridlines every \$5 million/);
  assert.match(html, /<th scope="col" class="viz-line-gl">L<\/th><th scope="col">T<\/th>/);
  assert.match(html, /<th scope="row">2024<\/th><td class="viz-line-gl">10<\/td><td>no figure<\/td>/);
  assert.match(html, /Figures in \$ million\./); // the one unit covers the table columns too
  assert.match(html, /The columns after L are in this table only, not drawn\./);
  assert.match(html, /<li>T: None in 2024\.<\/li>/);
  // the table sits in a focusable region a keyboard can scroll, and its columns' cites reach the sources list
  assert.match(html, /<section class="viz-line-scroll" aria-label="Line: table" tabindex="0"><table/);
  const tags = findVisualTags(fixture(v), v);
  assert.ok(tags.includes("[SRC:t.pdf p.3]"), tags); // p.3 is only in the table column
  // a header row groups the table columns under their own label (#301)
  assert.match(html, /<colgroup span="2"><\/colgroup><colgroup span="1"><\/colgroup>/);
  assert.match(html, /<tr><td colspan="2"><\/td><th scope="colgroup">Parts of L<\/th><\/tr>/);
});

it("says whether a conditions group needs all or any of its boxes", () => {
  const v = {
    id: "c",
    kind: "conditions",
    title: "Rule",
    groups: [
      { mode: "all", boxes: [{ label: "A" }] },
      { mode: "any", boxes: [{ label: "B" }, { label: "C" }] },
    ],
    result: { label: "R" },
  };
  assert.equal(
    renderVisualText(fixture(v), v),
    "<ul><li>All of these:<ul><li>A</li></ul></li><li>At least one of these:<ul><li>B</li><li>C</li></ul></li><li>Result: R</li></ul>",
  );
});

describe("renderNotesBlock", () => {
  it("is a heading on the visual's own page", () => {
    assert.equal(renderNotesBlock(true, "Notes", "<ul></ul>"), '<h3 class="viz-notes-title">Notes</h3><ul></ul>');
  });
  it("is a disclosure when embedded", () => {
    assert.equal(
      renderNotesBlock(false, "Text version", "<p>x</p>"),
      '<details class="viz-fns"><summary>Text version</summary><p>x</p></details>',
    );
  });
});

describe("calendar", () => {
  const ev = (id, event, start, end, status) => ({ id, event, start, end, status, source: `[SRC:t.pdf p.${id}]` });
  const cal = () => ({
    dataRows: {
      "data/c/a": ev("a", "Session", "2027-01-01", "2027-01-31", "set by law"),
      "data/c/b": ev("b", "Forecast", "2027-01-31", "", "tentative"),
      "data/c/m": ev("m", "Votes", "2027-02", "", "expected"),
    },
    derived: {},
    entities: {},
    FILE_ENTITY: {},
    visuals: {
      k: {
        id: "k",
        kind: "calendar",
        title: "Cal",
        from: "2027-01",
        to: "2027-02",
        lanes: [
          { label: "Legislature", events: ["data/c/a", "data/c/m"] },
          { label: "Forecasts", events: ["data/c/b"] },
        ],
        rule: "data/c/b",
        notes: ["A note [SRC:t.pdf p.n]."],
      },
    },
  });
  it("places events by day from the first of `from` to the end of `to`", () => {
    // Jan 1 to Mar 1 is 59 days: Jan 31 is day 30 (50.85%); the session runs Jan 1 to the end of Jan 31, 31 days
    // (52.54%); a month-only span covers all of February, 28 days (47.46%)
    const html = renderVisual(cal(), "k", true);
    assert.match(html, /cal-bar cal-law" style="left:0\.00%;width:52\.54%/);
    assert.match(html, /cal-pt cal-tentative[^"]*" style="left:50\.85%/);
    assert.match(html, /cal-bar cal-expected" style="left:52\.54%;width:47\.46%/);
    assert.match(html, /cal-rule" style="left:50\.85%/);
  });
  it("writes a month-only span as months", () => {
    assert.equal(formatCalendarDate({ start: "2027-04", end: "2027-05" }), "April to May 2027");
    assert.equal(formatCalendarDate({ start: "2026-12", end: "2027-01" }), "December 2026 to January 2027");
    assert.equal(formatCalendarDate({ start: "2026-12-01", end: "2027-01-05" }), "Dec. 1, 2026 to Jan. 5, 2027");
  });
  it("lists every event by date, saying which are tentative or expected", () => {
    const list = renderVisual(cal(), "k", true).split('<ol class="cal-list')[1].split("</ol>")[0];
    const items = [...list.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) =>
      m[1]
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    );
    assert.deepEqual(items, [
      "Jan. 1 to Jan. 31, 2027 Legislature Session [SRC:t.pdf p.a]",
      "Jan. 31, 2027 Forecasts Forecast (tentative date) [SRC:t.pdf p.b]",
      "February 2027 Legislature Votes (expected) [SRC:t.pdf p.m]",
    ]);
  });
});

describe("sankey", () => {
  // two sources of $10M and $20M into M, which sends $30M on to Z: column totals are 30, 30 and 30
  const v = {
    id: "s",
    kind: "sankey",
    title: "Sankey",
    column: "value",
    unit: "$M",
    nodes: [
      { id: "a", label: "A", col: 0 },
      { id: "b", label: "B", col: 0 },
      { id: "m", label: "M", col: 1 },
      { id: "z", label: "Z", col: 2 },
    ],
    links: [
      { from: "a", to: "m", ref: "data/t/1" },
      { from: "b", to: "m", ref: "data/t/2" },
      { from: "m", to: "z", ref: "data/t/3" },
    ],
  };
  const html = () => renderVisual(fixture(v), "s", true);
  it("draws each link as wide as its amount, to one scale", () => {
    const w = [...html().matchAll(/<path class="sk-link" d="[^"]+" stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]));
    assert.equal(w.length, 3);
    assert.ok(Math.abs(w[1] - 2 * w[0]) < 0.01 && Math.abs(w[2] - 3 * w[0]) < 0.01, String(w));
  });
  it("sizes a node by the larger of what comes in and what goes out", () => {
    const h = [...html().matchAll(/<rect class="sk-node" x="[\d.]+" y="[\d.]+" width="[\d.]+" height="([\d.]+)"/g)].map(
      (m) => Number(m[1]),
    );
    assert.equal(h.length, 4);
    assert.ok(Math.abs(h[2] - (h[0] + h[1])) < 0.01 && Math.abs(h[3] - h[2]) < 0.01, String(h));
  });
  it("labels each node with its amount", () => {
    for (const t of [">A</tspan>", ">$10 million</tspan>", ">M</tspan>", ">$30 million</tspan>"])
      assert.ok(html().includes(t), t);
  });
  it("lists every link in the text version", () => {
    for (const t of [
      '<th scope="row">A</th><td class="sk-to">M</td><td>$10.0 million</td>',
      '<th scope="row">M</th><td class="sk-to">Z</td><td>$30.0 million</td>',
    ])
      assert.ok(html().includes(t), t);
  });
  it("colours each band by its source node's stream and names the streams in a key", () => {
    const streams = [
      { id: "x", label: "Stream X" },
      { id: "y", label: "Stream Y" },
    ];
    const nodes = v.nodes.map((n) => ({ ...n, stream: { a: "x", m: "y" }[n.id] }));
    const out = renderVisual(fixture({ ...v, streams, nodes }), "s", true);
    const cls = [...out.matchAll(/<path class="sk-link([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(cls, [" sk-s1", "", " sk-s2"]);
    assert.ok(out.includes('<span class="viz-swatch sk-sw sk-s2" aria-hidden="true"></span>Stream Y'));
  });
});

// Bad chart data fails the build with an error naming the file and row (#488)
describe("bad chart data", () => {
  const withRows = (v, rows) => ({ ...fixture(v), dataRows: { ...fixture(v).dataRows, ...rows } });
  it("throws on a chart value that isn't a number, naming the visual and row", () => {
    const v = bars({ label: "A", ref: "data/t/1" }, { label: "X", ref: "data/t/x" });
    assert.throws(
      () => renderVisual(withRows(v, { "data/t/x": row("x", "~9.9") }), "b", true),
      /analysis\/visuals\/b\.json: data\/t\/x: value "~9\.9" isn't a number/,
    );
  });
  it("accepts a value with spaces around it, as Number() reads it", () => {
    const v = bars({ label: "A", ref: "data/t/p" });
    assert.ok(renderVisual(withRows(v, { "data/t/p": row("p", " 12.5") }), "b", true).includes("12.5"));
  });
  it("throws on a missing column", () => {
    const v = { ...bars({ label: "A", ref: "data/t/1" }), column: "amount" };
    assert.throws(() => renderVisual(fixture(v), "b", true), /b\.json: data\/t\/1: amount "undefined" isn't a number/);
  });
  const sk = (links, unit = "$M") => ({
    id: "s",
    kind: "sankey",
    title: "S",
    column: "value",
    unit,
    nodes: [
      { id: "a", label: "A", col: 0 },
      { id: "m", label: "M", col: 1 },
      { id: "z", label: "Z", col: 2 },
    ],
    links: [
      { from: "a", to: "m", ref: "data/t/3" },
      { from: "m", to: "z", ref: links },
    ],
  });
  it("throws when a sankey node's flows in and out differ by more than their rounding", () => {
    // M takes in 30 and sends on 20; two whole figures allow 0.5 + 0.5 = 1
    assert.throws(
      () => renderVisual(fixture(sk("data/t/2")), "s", true),
      /s\.json: node m takes in 30 but sends on 20/,
    );
  });
  it("allows half a unit of each figure's last digit", () => {
    // in "30", out "30.5": 0.5 + 0.05 = 0.55 allowed, a gap of 0.5 passes; out "31": 0.5 + 0.5 = 1, a gap of 1 passes
    for (const n of ["30.5", "31"]) {
      const f = withRows(sk("data/t/r"), { "data/t/r": row("r", n) });
      assert.ok(renderVisual(f, "s", true).includes(`>$${n} million</tspan>`), n);
      assert.match(renderVisual(f, "s", true), /<section class="viz-line-scroll" aria-label="S: table" tabindex="0">/);
    }
    // out "30.6": 0.55 allowed, a gap of 0.6 fails
    const f = withRows(sk("data/t/r"), { "data/t/r": row("r", "30.6") });
    assert.throws(() => renderVisual(f, "s", true), /node m takes in 30 but sends on 30\.6/);
  });
  it("throws on a sankey row in a unit other than $M", () => {
    const f = withRows(sk("data/t/d"), { "data/t/d": { ...row("d", "30"), unit: "$" } });
    assert.throws(() => renderVisual(f, "s", true), /s\.json: data\/t\/d is in \$, but a sankey draws \$M only/);
  });
  it("throws on a flow arrow to a box that doesn't exist", () => {
    const v = {
      id: "f",
      kind: "flow",
      title: "F",
      columns: 1,
      rows: [{ groups: [{ name: "G", boxes: [{ id: "a", label: "A" }] }] }],
      arrows: [{ from: "a", to: "nope", label: "x" }],
    };
    assert.throws(
      () => renderVisual(fixture(v), "f", true),
      /f\.json: an arrow goes from a to nope, which isn't a box/,
    );
  });
});

describe("calendar dates", () => {
  it("labels a month-only span by its months", () => {
    const f = {
      dataRows: {
        "data/c/m": { id: "m", event: "Votes", start: "2027-02", end: "2027-03", status: "set by law", source: "" },
      },
      derived: {},
      entities: {},
      FILE_ENTITY: {},
      visuals: {
        k: {
          id: "k",
          kind: "calendar",
          title: "Cal",
          from: "2027-01",
          to: "2027-03",
          lanes: [{ label: "L", events: ["data/c/m"] }],
        },
      },
    };
    const html = renderVisual(f, "k", true);
    assert.ok(html.includes("Votes, February to March"), html.match(/Votes[^<]*/)?.[0]);
    assert.ok(!html.includes("undefined"));
  });
});

describe("formatFigure", () => {
  it("drops the minus sign from a figure that rounds to zero", () => {
    assert.equal(formatFigure({ value: "-0.001", unit: "$" }, "2"), "$0.00");
    assert.equal(formatFigure({ value: "-41.75", unit: "$" }, "2"), "−$41.75");
  });
});

describe("pie", () => {
  const f = (vals, shares = { sa: "60.0", sb: "50.0" }) => ({
    dataRows: Object.fromEntries(Object.entries(vals).map(([id, val]) => [`data/p/${id}`, row(id, val)])),
    derived: Object.fromEntries(Object.entries(shares).map(([id, val]) => [`p/${id}`, { id, value: val, unit: "%" }])),
    entities: {},
    FILE_ENTITY: {},
    visuals: {
      p: {
        id: "p",
        kind: "pie",
        title: "P",
        column: "value",
        unit: "million",
        total: "data/p/t",
        groups: [
          {
            ref: "data/p/g",
            label: "G",
            slices: [
              { ref: "data/p/a", label: "A", share: "derived/p/sa" },
              { ref: "data/p/b", label: "B", share: "derived/p/sb" },
            ],
          },
        ],
      },
    },
  });
  it("throws when a group's slices don't add up to it, past rounding", () =>
    // slices 6 + 5 = 11 against a group of 10: three whole figures allow 1.5, the gap is 1, so this passes;
    // 7 + 5 = 12 is a gap of 2 and fails
    assert.throws(
      () => renderVisual(f({ t: "10", g: "10", a: "7", b: "5" }), "p", true),
      /p\.json: group data\/p\/g: its slices add up to 12, not 10/,
    ));
  it("accepts slices off by rounding", () =>
    assert.ok(renderVisual(f({ t: "10", g: "10", a: "6", b: "5" }), "p", true).includes("conic-gradient")));
  it("throws on a ring with nothing in it", () =>
    assert.throws(
      () => renderVisual(f({ t: "0", g: "0", a: "0", b: "0" }), "p", true),
      /p\.json: a ring adds up to 0/,
    ));
  it("shows a share of 0.0 as <0.1% only when the slice isn't 0", () => {
    const html = renderVisual(f({ t: "1000", g: "1000", a: "1000", b: "0.2" }, { sa: "100.0", sb: "0.0" }), "p", true);
    assert.ok(html.includes("<td>0.2</td><td>&lt;0.1%</td>"), html);
    const zero = renderVisual(f({ t: "1000", g: "1000", a: "1000", b: "0" }, { sa: "100.0", sb: "0.0" }), "p", true);
    assert.ok(zero.includes("<td>0</td><td>0%</td>"), zero);
  });
});

it("switches between two views of a line on one scale, each with its own table", () => {
  const v = {
    id: "l",
    kind: "line",
    title: "Line",
    column: "value",
    unit: "$M",
    x_label: "Year",
    x: ["2024", "2025", "2026"],
    view_label: "Before",
    series: [{ label: "L", points: ["data/t/1", "data/t/2", "data/t/1"] }],
    alt_view: {
      label: "After",
      subtitle: "Adjusted.",
      series: [{ label: "L", points: ["data/t/1", "data/t/3", "data/t/1"] }],
    },
  };
  const html = renderVisual(fixture(v), "l", true);
  // one radio group names both views; the first is shown until the second is picked (CSS :has, no script)
  assert.match(html, /<fieldset class="viz-views-pick"><legend class="vh">Show<\/legend>/);
  assert.match(
    html,
    /<input type="radio" name="l-view" id="l-view1" class="viz-vw1" checked><label for="l-view1">Before<\/label>/,
  );
  assert.match(
    html,
    /<input type="radio" name="l-view" id="l-view2" class="viz-vw2"><label for="l-view2">After<\/label>/,
  );
  assert.equal(html.match(/<path /g).length, 2);
  // the scale is shared: the before view alone (top 20) would step every $5 million; with the after view's 30, both step $10 million
  assert.equal(html.match(/Gridlines every \$10 million/g).length, 2);
  assert.match(html, /<div class="viz-view viz-view2"><p class="viz-sub">Adjusted\. Gridlines/);
  // the text version has a table per view, each named for its view
  assert.match(html, /<caption class="vh">Line: Before<\/caption>/);
  assert.match(html, /<caption class="vh">Line: After<\/caption>/);
  assert.match(html, /<p class="viz-pie-note"><b>After<\/b><\/p><p class="viz-pie-note">Figures in/);
  assert.match(html, /aria-label="Line: After: table"/);
  const tags = findVisualTags(fixture(v), v);
  assert.ok(tags.includes("[SRC:t.pdf p.3]"), tags); // p.3 is only in the after view
});

describe("chart scales", () => {
  const line = (pts) => ({
    ...fixture({
      id: "l",
      kind: "line",
      title: "L",
      column: "value",
      unit: "$M",
      x_label: "Year",
      x: pts.map((_, i) => String(2020 + i)),
      series: [{ label: "S", points: pts }],
    }),
    dataRows: { "data/t/0": row("0", "0"), "data/t/1": row("1", "10") },
  });
  it("throws, naming the visual, on a line with no values", () =>
    assert.throws(
      () => renderVisual(line([null, null]), "l", true),
      /analysis\/visuals\/l\.json: no value above 0 to scale/,
    ));
  it("throws, naming the visual, on bars that are all 0", () => {
    const v = bars({ label: "A", ref: "data/t/0" });
    const ctx = { ...fixture(v), dataRows: { "data/t/0": row("0", "0") } };
    assert.throws(() => renderVisual(ctx, "b", true), /analysis\/visuals\/b\.json: no value above 0 to scale/);
  });
});

describe("strip", () => {
  // five districts: 95% of the way through the list is $16,000, so the scale steps by $2,000 from $10,000 to
  // $16,000 and the $90,000 one sits past its end
  const values = {
    a: ["11000", "500"],
    b: ["12000", "400"],
    c: ["13000", "300"],
    d: ["16000", "20"],
    e: ["90000", "1.5"],
  };
  const v = {
    id: "s",
    kind: "strip",
    title: "Strip",
    unit: "$",
    districts: "d",
    size: "admr",
    size_label: "Students",
    value: "derived/z/per",
    value_label: "Money per student",
    notes: ["N [SRC:t.pdf p.1]."],
  };
  const rows = Object.entries(values).map(([id, [, admr]]) => ({
    id,
    district: `District ${id.toUpperCase()}`,
    county: "Lane",
    admr,
    source: "[SRC:t.pdf p.2]",
  }));
  const f = {
    ...fixture(v),
    tables: { "d.csv": rows },
    dataRows: Object.fromEntries(rows.map((r) => [`data/d/${r.id}`, r])),
    derived: {
      "z/per": { value: "12500", unit: "$" },
      ...Object.fromEntries(Object.entries(values).map(([id, [value]]) => [`z/per_${id}`, { value, unit: "$" }])),
    },
  };
  const html = renderVisual(f, "s", true);
  it("draws one dot per district, at a wide and a narrow width", () => {
    assert.equal(html.match(/<circle /g).length, 10);
    assert.equal(html.match(/<svg /g).length, 2);
  });
  it("names the districts past the end of the scale, with their figures", () => {
    assert.ok(html.includes("1 district is past $16,000"), html);
    assert.ok(html.includes("District E ($90,000)"));
    assert.equal(html.match(/class="strip-out"/g).length, 2);
  });
  it("names each dot with its county, figure and students, which the page script shows as a note", () => {
    const note = "<title>District E\nLane County\nMoney per student: $90,000\nStudents: 1.5</title>";
    assert.equal(html.split(note).length - 1, 2);
    assert.ok(html.includes('<script type="module" src="/assets/strip-notes.js"></script>'));
  });
  it("marks the state figure", () => {
    assert.ok(html.includes("State average $12,500"));
  });
  it("lists every district by name in the text version, with its county, students and figure", () => {
    const names = [...html.matchAll(/<th scope="row">([^<]+)</g)].map((m) => m[1]);
    assert.deepEqual(names, ["District A", "District B", "District C", "District D", "District E"]);
    assert.ok(
      html.includes(
        '<th scope="row">District E<span class="strip-county">Lane County</span></th><td>1.5</td><td>$90,000</td>',
      ),
    );
  });
  it("cites the state figure's row and the notes, not each district's row", () => {
    assert.deepEqual(findVisualTags(f, v), ["[DER:z/per]", "[SRC:t.pdf p.1]"]);
  });
  // the same five districts with other figures: `state` for the average, `past` for districts C to E
  const withValues = (state, past) => ({
    ...f,
    derived: {
      ...f.derived,
      "z/per": { value: state, unit: "$" },
      ...Object.fromEntries(Object.entries(past).map(([id, value]) => [`z/per_${id}`, { value, unit: "$" }])),
    },
  });
  it("says nothing about the scale's end when every district fits", () => {
    assert.ok(!renderVisual(withValues("12500", { e: "16000" }), "s", true).includes("strip-past"));
  });
  it("counts several districts past the end, highest first", () => {
    // 41 districts: 95% of the way through is the 39th value, so the two highest sit past the end
    const more = Array.from({ length: 36 }, (_, i) => ({ ...rows[0], id: `m${i}`, district: `More ${i}` }));
    const big = withValues("12500", {
      d: "80000",
      e: "90000",
      ...Object.fromEntries(more.map((r) => [r.id, "11000"])),
    });
    big.tables = { "d.csv": [...rows, ...more] };
    big.dataRows = Object.fromEntries(big.tables["d.csv"].map((r) => [`data/d/${r.id}`, r]));
    assert.match(
      renderVisual(big, "s", true),
      /2 districts are past \$13,000, .*: District E \(\$90,000\), District D \(\$80,000\)\./,
    );
  });
  it("opens the average's label to the left when the line is in the right half", () => {
    assert.match(html, /text-anchor="start">State average/);
    assert.match(renderVisual(withValues("15000", {}), "s", true), /text-anchor="end">State average/);
  });
  it("throws when a district has no figure", () => {
    const { "z/per_c": _, ...derived } = f.derived;
    assert.throws(() => renderVisual({ ...f, derived }, "s", true), /s\.json: no row derived\/z\/per_c/);
  });
});
