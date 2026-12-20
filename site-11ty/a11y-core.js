// pattern: functional core
// What a11y.js reports from axe-core's results: WCAG A and AA violations fail the check; best-practice findings and
// the elements axe can't decide (mostly contrast over chart shapes) are listed for a person to look at.

/** axe-core rule tags: WCAG 2.0, 2.1 and 2.2 at levels A and AA. */
export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** Every tag a11y.js asks axe-core to run. */
export const AXE_TAGS = [...WCAG_TAGS, "best-practice"];

/**
 * @typedef {{ id: string, impact: string | null, help: string, tags: string[], targets: string[] }} Finding
 * @typedef {{ name: string, violations: Finding[], incomplete: Finding[] }} Scan
 */

/**
 * The URL of each built page from its file under _site/ (`a/index.html` is `/a/`), sorted.
 * @param {string[]} files
 */
export function buildPageUrls(files) {
  return files.map((f) => `/${f.endsWith("index.html") ? f.slice(0, -"index.html".length) : f}`).sort();
}

/**
 * The file under _site/ that a URL path serves: a folder's index.html, or the file itself.
 * @param {string} pathname
 */
export function getFilePath(pathname) {
  const path = decodeURIComponent(pathname);
  return `_site${path}${path.endsWith("/") ? "index.html" : ""}`;
}

/** @param {Finding} finding */
function isWcag(finding) {
  return finding.tags.some((tag) => WCAG_TAGS.includes(tag));
}

/** @param {string} label @param {string} name @param {Finding} f */
function formatFinding(label, name, f) {
  const shown = f.targets.slice(0, 3).join(", ");
  const more = f.targets.length > 3 ? ` and ${f.targets.length - 3} more` : "";
  return `${label} ${name}: ${f.id} (${f.impact}) ${f.help}: ${shown}${more}`;
}

/**
 * The report for a run: one line per violation, then one line per rule axe couldn't decide, with how many elements
 * and pages it covers. `failed` counts the WCAG violations.
 * @param {Scan[]} scans
 */
export function formatReport(scans) {
  const fails = scans.flatMap((s) => s.violations.filter(isWcag).map((f) => formatFinding("FAIL", s.name, f)));
  const notes = scans.flatMap((s) =>
    s.violations.filter((f) => !isWcag(f)).map((f) => formatFinding("best practice", s.name, f)),
  );
  /** @type {Map<string, { elements: number, pages: number }>} */
  const review = new Map();
  for (const s of scans)
    for (const f of s.incomplete) {
      const r = review.get(f.id) ?? { elements: 0, pages: 0 };
      review.set(f.id, { elements: r.elements + f.targets.length, pages: r.pages + 1 });
    }
  const reviews = [...review].map(
    ([id, r]) => `needs review: ${id} on ${r.elements} elements in ${r.pages} scans (axe can't decide; check by eye)`,
  );
  const summary = `${scans.length} scans: ${fails.length} WCAG violations, ${notes.length} best-practice findings`;
  return { failed: fails.length, lines: [...fails, ...notes, ...reviews, summary] };
}
