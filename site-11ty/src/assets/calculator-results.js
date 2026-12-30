// pattern: functional core
// What the formula calculator shows about computeResults()'s results (#358, #484): reads the inputs, and sums, groups and
// lays out the results; the formula itself is computeResults() in ssf-formula.js. Data in, data out, no text or HTML.
// calculator-view.js formats them; calculator.js reads the page, calls both and writes the results. Tested in test/calculator-core.test.js.

/** @typedef {import("./ssf-formula.js").Row} Row */
/** @typedef {import("./ssf-formula.js").District} District */
import {
  BASE_TARGET,
  computeResults,
  computeSum,
  countDistrictSped,
  countSped,
  getDeptPoverty,
  KEYS,
  LAW_CAP,
} from "./ssf-formula.js";
import { buildSwarm, computeQuantile } from "./swarm.js";

// a change's direction as shown, rounded to the dollar: 1 up, −1 down, 0 for "$0"
export function getDirection(v) {
  return Math.round(Math.abs(v)) === 0 ? 0 : Math.sign(v);
}

// how many changes go up and down, as shown
export function countMoves(list) {
  return {
    up: list.filter((x) => getDirection(x.change) > 0).length,
    down: list.filter((x) => getDirection(x.change) < 0).length,
  };
}

// the changes added up
export function computeChangeTotal(rows) {
  return computeSum(rows, (x) => x.change);
}
// how much more of their formula amounts the $0-grant districts' local taxes cover (computeResults()'s zero* figures)
export function computeLocalCovers({ zeroFormula, zeroGrants }) {
  return zeroFormula - zeroGrants;
}

// each box's allowed range: 0 to 3 for a weight, 0.5 to 2 for the small school corrections' scale
export function getWeightBounds(k) {
  return k === "small" ? [0.5, 2] : [0, 3];
}

// values: each box's number (NaN when empty); a box outside its range keeps current law's weight and is named
export function readWeights(values, law) {
  const ok = (k) =>
    Number.isFinite(values[k]) && values[k] >= getWeightBounds(k)[0] && values[k] <= getWeightBounds(k)[1];
  const invalid = Object.keys(law).filter((k) => !ok(k));
  const weights = Object.fromEntries(Object.keys(law).map((k) => [k, invalid.includes(k) ? law[k] : values[k]]));
  return { weights, invalid };
}

// result: computeResults()'s output; pot: the formula's total. The counts take changes that show as $1 or more, the
// dollar totals every change
/** @param {{rows: Row[], holdHarmless: number, ratio?: number}} result @param {number} pot */
export function computeSummary({ rows, holdHarmless, ratio }, pot) {
  // money shifted = what every district gaining money gains
  const gain = rows.reduce((t, x) => t + Math.max(0, x.change), 0);
  const { up, down } = countMoves(rows);
  return { gain, share: gain / pot, loss: holdHarmless, up, down, none: rows.length - up - down, ratio };
}

// The special education cap box: a percent of ADMr, or "none"
export const CAP_VALUES = [...Array.from({ length: 10 }, (_, i) => String(11 + i)), "none"];
export function formatCapValue(cap) {
  return cap === Infinity ? "none" : String(Math.round(cap * 100));
}
export function readCap(value) {
  return value === "none" ? Infinity : Number(value) / 100;
}

// The weighted students the department funds outside any district (computeResults()'s outside, in target dollars at
// $4,500 each), as one more row: their count is held, so only the ratio moves their money
export const OUTSIDE_ID = "outside";
export function buildOutsideRow({ outside, ratio }, odeRatio) {
  const ode = outside * odeRatio;
  const grant = outside * ratio;
  return {
    id: OUTSIDE_ID,
    name: "Programs outside districts",
    county: "Statewide",
    ode,
    grant,
    change: grant - ode,
    perWeighted: BASE_TARGET * (ratio - odeRatio),
    ext: outside / BASE_TARGET,
    odeTotal: ode,
    total: grant,
  };
}

// A weight against current law's: the change, and the weighted students it adds statewide (students: the 2026-27
// count), both 0 at current law
export function computeWeightChange(weight, law, students) {
  const delta = weight - law;
  if (Math.abs(delta) < 1e-9) return { delta: 0, added: 0 };
  return { delta, added: Math.abs(delta) * students };
}

// Each group's 2026-27 students statewide (keys: the groups), special education counted at the cap
/** @type {(districts: District[], keys: string[], cap?: number) => Record<string, number>} */
export function countStudents(districts, keys, cap = LAW_CAP) {
  return Object.fromEntries(
    keys.map((k) => [
      k,
      computeSum(districts, (d) => (k === "sped" ? countDistrictSped(d, "cur", cap) : d.counts.cur[k])),
    ]),
  );
}

// countStudents() with the department's own poverty count, whichever count the districts hold
/** @type {(districts: District[], keys: string[], cap?: number) => Record<string, number>} */
export function countDeptStudents(districts, keys, cap = LAW_CAP) {
  return {
    ...countStudents(districts, keys, cap),
    poverty: computeSum(districts, (d) => getDeptPoverty(d, "cur")),
  };
}

// The cap against current law's: special education students it adds to the 2026-27 count statewide
/** @type {(districts: District[], cap: number) => number} */
export function computeCapAdded(districts, cap) {
  return computeSum(districts, (d) => countDistrictSped(d, "cur", cap) - d.counts.cur.sped);
}

// The poverty count against current law's: students in poverty it adds to the 2026-27 count statewide
/** @type {(districts: District[]) => number} */
export function computePovertyAdded(districts) {
  return computeSum(districts, (d) => (d.povertyDept ? d.counts.cur.poverty - d.povertyDept.cur : 0));
}

// Students a cap adds in 2026-27 if approved students count on top of it, not toward it (the cap paragraph)
export function computeOnTopAdded(districts, cap) {
  return computeSum(districts, ({ iep: { cur }, counts }) => {
    const sped = counts.cur.sped;
    const counted = countSped(cur.child, cur.capped, cur.capped, cap) + sped - cur.capped;
    return Math.max(sped, Math.min(cur.child, counted)) - sped;
  });
}
// Two years of added students at the 2026-27 amount per weighted student, $4,500 times the funding ratio
export function computeCapCost(added, ratio) {
  return added * BASE_TARGET * ratio * 2;
}

// "Who gains and loses": districts by size (ADMr, 2026-27) and by NCES locale type
const SIZES = [
  [250, "Under 250"],
  [1000, "250 to 999"],
  [5000, "1,000 to 4,999"],
  [20000, "5,000 to 19,999"],
  [Infinity, "20,000 or more"],
];
export const SIZE_NAMES = /** @type {string[]} */ (SIZES.map(([, name]) => name));
// a NaN admr matches no size, so it throws
export function getSizeGroup(admr) {
  return /** @type {[number, string]} */ (SIZES.find(([max]) => admr < max))[1];
}
// NCES locale codes: 11-13 city, 21-23 suburb, 31-33 town, 41-43 rural
const LOCALES = ["City", "Suburb", "Town", "Rural"];
// shown rural first, so the locale table runs the same way as the size table, small to large
export const LOCALE_NAMES = [...LOCALES].reverse();
export function getLocaleName(code) {
  return LOCALES[Math.floor(code / 10) - 1];
}

// rows: computeResults()'s rows; groupOf: each row's group name; names: the groups in order (empty ones are left out)
/** @param {Row[]} rows @param {(string | undefined)[]} groupOf @param {string[]} names */
export function buildGroups(rows, groupOf, names) {
  return names
    .map((name) => {
      const g = rows.filter((_, i) => groupOf[i] === name);
      const { up, down } = countMoves(g);
      const total = computeChangeTotal(g);
      // the change as a share of the group's formula funding (state grant plus local revenue), in percent
      const funding = computeSum(g, (x) => x.odeTotal);
      return {
        name,
        n: g.length,
        up,
        down,
        none: g.length - up - down,
        total,
        pct: funding ? (total / funding) * 100 : 0,
      };
    })
    .filter((x) => x.n);
}

// "Who gains and loses" chart: each district with a grant, at its rise in weighted students (x) and its change as a
// share of its formula funding (y); a $0-grant district doesn't move until its grant starts, so it's left out
/** @param {Row[]} rows @param {District[]} districts */
export function buildScatterPoints(rows, districts) {
  return rows
    .map((x, i) => ({ ...x, admr: districts[i].admr.cur }))
    .filter((x) => x.ode > 0)
    .map((x) => ({ name: x.name, change: x.change, admr: x.admr, x: x.admw / x.ext - 1, y: x.change / x.odeTotal }));
}

// the chart's scale steps, as shares; a value snaps up to the next one
const STEPS = [0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2];
function toStep(v) {
  return v <= 0 ? 0 : (STEPS.find((s) => s >= v - 1e-12) ?? Math.ceil(v));
}

// "Who gains and loses" chart's layout, a beeswarm: each district with a grant sits along one axis at its change as
// a share of its formula funding, sized by resident students; dots that would overlap stack up and down.
// points: buildScatterPoints(); boxWidth: the box's width in px. calculator-view.js's renderSwarm() draws it.
export function buildSwarmLayout(points, boxWidth) {
  const width = Math.max(boxWidth, 280); // a hidden box measures 0
  const narrow = width < 500;
  const [L, R, T] = [12, 12, 46];
  // the scale snaps to a step, so it holds still while a weight changes a little, and fits 98% of districts: the
  // few tiny ones beyond sit on the edge, outlined (their true figures show on hover)
  const lim =
    toStep(
      computeQuantile(
        points.map((p) => Math.abs(p.y)),
        0.98,
      ),
    ) || 0.01;
  const off = (p) => Math.abs(p.y) > lim;
  const X = (v) => L + ((Math.min(Math.max(v, -lim), lim) + lim) / (2 * lim)) * (width - L - R);
  const moved = points.some((p) => getDirection(p.change) !== 0);
  // at current law, one row at zero
  const { placed, half } = buildSwarm(
    points.map((p, i) => ({ p, i, cx: X(p.y), weight: p.admr })),
    { narrow, flat: !moved },
  );
  const [top, bottom] = [-half, half];
  const mid = T - top + 6;
  const base = mid + bottom + 8; // the axis line, under the lowest dot
  const H = base + 40;
  // a light line at every 1% (5% or 10% once lines would sit closer than 4px), so a wider scale reads as wider
  const step = [0.01, 0.05, 0.1].find((v) => (v * (width - L - R)) / (2 * lim) >= 4) ?? 0.1;
  // highest and lowest, for the labels in the top corners
  const hi = placed.length ? placed.reduce((a, b) => (b.p.y > a.p.y ? b : a)) : undefined;
  const lo = placed.length ? placed.reduce((a, b) => (b.p.y < a.p.y ? b : a)) : undefined;
  return {
    width,
    narrow,
    L,
    R,
    T,
    lim,
    X,
    off,
    moved,
    placed,
    mid,
    base,
    H,
    step,
    hi,
    lo,
    outside: points.filter(off).length,
    ...countMoves(points),
  };
}

// Which weight moves the most money: each weight raised by 0.1 from the weights tried, one at a time, at the same cap.
//   students: the weighted students (extended ADMw) the step adds in the districts
//   moved: what every district that gets more gains
//   share: moved ÷ what those students are worth at the funding ratio before the step, the part that changes district
// The share is the same at any small step, so it compares weights for 262 students and for 66,000 alike.
// Largest share first; a weight no district has students for (students 0) has no share and comes last.
/** @param {import("./ssf-formula.js").Model} model @param {Record<string, number>} weights @param {number} [cap] */
export function computeWeightEffects(model, weights, cap = LAW_CAP) {
  const from = computeResults(model, weights, cap);
  const effects = KEYS.map((key) => {
    const r = computeResults(model, { ...weights, [key]: weights[key] + 0.1 }, cap);
    const changes = r.rows.map((x, i) => ({ change: x.grant - from.rows[i].grant }));
    const students = computeSum(model.districts, (_d, i) => r.rows[i].admw - from.rows[i].admw);
    const worth = computeSum(model.districts, (d, i) => d.target * (r.rows[i].admw - from.rows[i].admw)) * from.ratio;
    const moved = computeSum(changes, (x) => Math.max(0, x.change));
    return { key, students, moved, share: worth > 1e-9 ? moved / worth : null, ...countMoves(changes) };
  });
  return effects.sort((a, b) => (b.share ?? -1) - (a.share ?? -1));
}

// "Who gains and loses" by kind of student (#534): all resident students, then those counted in poverty, English
// learners and special education (the IEP child count, or the department's count where a district has none)
export const STUDENT_KEYS = ["poverty", "el", "sped"];
function getStudentCount(d, key) {
  if (key === "all") return d.admr.cur;
  if (key !== "sped") return d.counts.cur[key];
  const child = d.iep?.cur?.child;
  return Number.isFinite(child) ? child : d.counts.cur.sped;
}
// the change in the district of the middle student: the first, from the lowest, to reach half the students
/** @param {{count: number, each: number}[]} list @param {number} students */
function computeStudentMedian(list, students) {
  let counted = 0;
  const sorted = [...list].sort((a, b) => a.each - b.each);
  const middle = sorted.find((x) => {
    counted += x.count;
    return counted >= students / 2;
  });
  return middle?.each ?? 0;
}
/**
 * One row per kind: its students, their districts' change in formula funding per resident student (the middle
 * student's and the average over the students), and the students, and shares of them, in districts whose change counts
 * as up or down (countMoves()).
 * @param {Row[]} rows @param {District[]} districts
 */
export function buildStudentRows(rows, districts) {
  const byId = new Map(rows.map((x) => [x.id, x]));
  return ["all", ...STUDENT_KEYS].map((key) => {
    const list = districts
      .filter((d) => d.admr.cur > 0 && getStudentCount(d, key) > 0)
      .map((d) => {
        const x = /** @type {Row} */ (byId.get(d.id));
        const change = x.total - x.odeTotal;
        return { count: getStudentCount(d, key), change, each: change / d.admr.cur };
      });
    const students = computeSum(list, (x) => x.count);
    const countIn = (way) =>
      computeSum(
        list.filter((x) => getDirection(x.change) === way),
        (x) => x.count,
      );
    const [up, down, same] = [countIn(1), countIn(-1), countIn(0)];
    const share = (v) => (students ? v / students : 0);
    return {
      key,
      students,
      median: computeStudentMedian(list, students),
      perStudent: share(computeSum(list, (x) => x.count * x.each)),
      up,
      down,
      same,
      upPct: share(up) * 100,
      downPct: share(down) * 100,
    };
  });
}

// "Who gains and loses" summary (#534): thresholds checked by the sweep test and stated on the method page
export const SPREAD_MIN = 0.2; // percentage points between a grouping's highest and lowest group
export const END_MIN_DISTRICTS = 5; // a smaller group is never an end
export const STILL_BELOW = 0.05; // a group whose percent is under this in size doesn't move

// The kinds of student that get a bullet: those whose weight differs from current law's, special education also when
// the cap does, and poverty also when the count does
/** @param {Record<string, number>} weights @param {Record<string, number>} law @param {number} cap @param {string} [povertyCount] */
export function getCandidates(weights, law, cap, povertyCount) {
  return STUDENT_KEYS.filter(
    (k) =>
      Math.abs(weights[k] - law[k]) > 1e-9 ||
      (k === "sped" && cap !== LAW_CAP) ||
      (k === "poverty" && povertyCount === "sep"),
  );
}

// an end's template: "still" doesn't move, "against" has most of its districts going against its total, else "normal"
function getEndMode(g) {
  if (Math.abs(g.pct) < STILL_BELOW) return "still";
  return (g.total > 0 && g.down > g.up) || (g.total < 0 && g.up > g.down) ? "against" : "normal";
}

// a grouping's highest and lowest eligible groups and whether they are worth naming: a spread of SPREAD_MIN with the
// ends pointing opposite ways, or one that doesn't move
function findEnds(rows) {
  const eligible = rows.filter((g) => g.n >= END_MIN_DISTRICTS);
  if (eligible.length < 2) return undefined;
  const high = eligible.reduce((a, b) => (b.pct > a.pct ? b : a));
  const low = eligible.reduce((a, b) => (b.pct < a.pct ? b : a));
  const spread = high.pct - low.pct;
  const still = Math.abs(high.pct) < STILL_BELOW || Math.abs(low.pct) < STILL_BELOW;
  const opposite = high.pct >= STILL_BELOW && low.pct <= -STILL_BELOW;
  return spread >= SPREAD_MIN - 1e-9 && (opposite || still) ? { spread, high, low } : undefined;
}

// the bullet after the district comparison: the 20,000-or-more group when it lies outside a size comparison, or, with
// no bullet at all, what the tables hold
function findContext(groupings, comparisons, students) {
  if (!comparisons.length) {
    if (students.length) return undefined;
    const all = groupings.flatMap((g) => g.rows.map((x) => Math.abs(x.pct)));
    return { kind: "none", max: Math.max(0, ...all) };
  }
  const size = comparisons.find((c) => c.key === "size");
  const large = groupings.find((g) => g.key === "size")?.rows.find((x) => x.name === SIZE_NAMES[SIZE_NAMES.length - 1]);
  if (size && large && (large.pct > size.high.pct || large.pct < size.low.pct))
    return { kind: "large", end: { ...large, mode: getEndMode(large) } };
  return undefined;
}

/**
 * What the summary names: the changed kinds of student with all students to compare, at most one district comparison
 * (the wider spread; size on a tie), then the context bullet.
 * @param {{key: string, rows: any[]}[]} groupings size, then locale, rows from buildGroups()
 * @param {ReturnType<typeof buildStudentRows>} studentRows
 * @param {string[]} candidates getCandidates()
 * @returns {{moved: boolean, students: any[], comparisons: any[], context: any}} moved: any change shows as $1 or more
 */
export function findComparisons(groupings, studentRows, candidates) {
  const students = candidates.length ? studentRows.filter((x) => candidates.includes(x.key)) : [];
  if (students.length) students.push(...studentRows.filter((x) => x.key === "all"));
  const comparisons = groupings
    .flatMap((g) => {
      const ends = findEnds(g.rows);
      return ends ? [{ key: g.key, ...ends }] : [];
    })
    .sort((a, b) => b.spread - a.spread)
    .slice(0, 1)
    .map((c) => ({
      ...c,
      high: { ...c.high, mode: getEndMode(c.high) },
      low: { ...c.low, mode: getEndMode(c.low) },
    }));
  const moved = groupings.some((g) => g.rows.some((x) => x.up + x.down > 0));
  return { moved, students, comparisons, context: findContext(groupings, comparisons, students) };
}

// findComparisons() on computeResults()'s rows and the districts they came from (the tests and the review script)
/** @param {Row[]} rows @param {District[]} districts @param {{weights: Record<string, number>, law: Record<string, number>, cap: number, povertyCount?: string}} settings */
export function getComparisons(rows, districts, { weights, law, cap, povertyCount }) {
  const groupings = [
    {
      key: "size",
      rows: buildGroups(
        rows,
        districts.map((d) => getSizeGroup(d.admr.cur)),
        SIZE_NAMES,
      ),
    },
    {
      key: "locale",
      rows: buildGroups(
        rows,
        districts.map((d) => getLocaleName(d.locale)),
        LOCALE_NAMES,
      ),
    },
  ];
  return findComparisons(groupings, buildStudentRows(rows, districts), getCandidates(weights, law, cap, povertyCount));
}
