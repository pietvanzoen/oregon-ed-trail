// pattern: imperative shell
// Runs axe-core in Chromium on every built page and on the interactive states below, and fails on a WCAG 2.2 A or AA
// violation (run after `npx eleventy`). What fails and what is only listed: a11y-core.js. Why a browser check:
// adr/20261220-1503-axe-in-a-browser-in-ci.md.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { AXE_TAGS, buildPageUrls, formatReport, getFilePath } from "./a11y-core.js";

const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const ORIGIN = "http://site.test";

// The finished 2025 session's bills list: a new session starts with too few bills for a filter or "Show all"
const BILLS_2025 = "/bills/2025/";

// The states a page script makes, which a scan of the built HTML can't reach. Add one when a page gains a control,
// card or view (.claude/rules/code.md, "Linters"). Each runs at desktop and phone width.
const STATES = [
  ["/search/?q=state+school+fund", "search results", (p) => p.locator("#search-results a").first().waitFor()],
  [
    "/search/?q=school",
    "search, more results",
    async (p) => {
      await p.click("#search-more button");
      await p.locator("#search-results > li").nth(20).waitFor();
    },
  ],
  [
    "/topics/formula/",
    "section link copied",
    async (p) => {
      await p.focus("#in-short-copy"); // hidden until the heading has hover or focus
      await p.keyboard.press("Enter");
      await p.locator(".copy-status:not(:empty)").waitFor(); // copied or not, by the browser's clipboard permission
    },
  ],
  // closed on phones, not shown on desktop; set rather than clicked
  [
    "/people/wright/",
    "On this page, open",
    (p) =>
      p.locator(".toc-closed").evaluate((d) => {
        d.open = true;
      }),
  ],
  ["/people/#senate-h", "a link to a group of legislators", (p) => p.locator("#senate-h").waitFor()],
  ["/topics/formula/", "citation card open", (p) => p.locator("button.cite").first().click()],
  [
    "/visuals/formula-money-per-student/",
    "strip chart, a dot's note open",
    async (p) => {
      await p.locator(".strip-svg:visible circle").first().hover({ force: true });
      await p.locator(".dot-note:visible").waitFor();
    },
  ],
  ["/quotes/", "quote filter on", (p) => p.locator(".quote-filter button").nth(1).click()],
  [
    "/tools/formula-calculator/",
    "calculator, weight changed",
    async (p) => {
      await p.fill("#w-el", "1");
      await p.locator("#w-el").blur(); // the page checks inputs on change
    },
  ],
  [
    "/tools/formula-calculator/",
    "calculator, SEP poverty count",
    async (p) => {
      await p.selectOption("#w-poverty_count", "sep");
      await p.locator("#calc-census:visible").waitFor();
    },
  ],
  [
    "/tools/formula-calculator/",
    "calculator, invalid weight",
    async (p) => {
      await p.fill("#w-el", "9");
      await p.locator("#w-el").blur();
      await p.locator("#w-el[aria-invalid=true]").waitFor();
    },
  ],
  [
    "/tools/formula-calculator/",
    "calculator, formula view, filtered and sorted",
    async (p) => {
      await p.check("input[name=calc-view][value=formula]", { force: true }); // the radio is styled as a button
      await p.fill("#calc-filter", "port");
      await p.click("button.calc-sort[data-sort=change]");
    },
  ],
  [
    BILLS_2025,
    "bills, searched and filtered",
    async (p) => {
      await p.click(".bill-filter button[data-filter=house]");
      await p.fill("#bill-q", "education");
      await p.locator("#bill-n", { hasText: "of" }).waitFor();
    },
  ],
  [
    BILLS_2025,
    "bills, the school funding and Ways and Means filters on",
    async (p) => {
      await p.click(".bill-filter button[data-filter=funding]");
      await p.click(".bill-filter button[data-filter=ways-means]");
      await p.locator("#bill-n", { hasText: "of" }).waitFor();
    },
  ],
  [
    BILLS_2025,
    "bills, one legislator's",
    async (p) => {
      await p.selectOption("#bill-by", "sponsor=ruiz");
      await p.locator("#bill-n", { hasText: "of" }).waitFor();
    },
  ],
  // closed on phones; set rather than clicked, which would close it on a wide screen
  [
    BILLS_2025,
    "bills, the steps open",
    (p) =>
      p.locator(".bill-path.is-placed details").evaluate((d) => {
        d.open = true;
      }),
  ],
  [BILLS_2025, "bills, a group opened", (p) => p.locator(".bill-more:not([hidden]) button").first().click()],
  ["/bills/2025/sb-5516/", "bill, full history open", (p) => p.getByText(/^See all \d+ actions$/).click()],
  ["/topics/school-revenue/", "a topic's bills, all shown", (p) => p.locator("section:has(>#bills) summary").click()],
  ["/topics/reserves/", "a topic's quotes, all shown", (p) => p.locator("section:has(>#quotes) summary").click()],
  [
    "/people/",
    "who decides, a committee's other members",
    (p) =>
      p
        .getByText(/^The other \d+ members$/)
        .first()
        .click(),
  ],
  [
    "/people/",
    "all legislators, searched and filtered",
    async (p) => {
      await p.click("[data-view=all]");
      await p.click("[data-filter=house]");
      await p.fill("#person-q", "education");
      await p.locator("#person-n", { hasText: "of" }).waitFor();
    },
  ],
  ["/people/ruiz/", "a legislator's earlier sessions", (p) => p.getByText(/^Earlier sessions since 2023/).click()],
  [
    "/committees/ways-and-means/",
    "a committee's members and bills, all shown",
    async (p) => {
      for (const summary of await p.locator("article details > summary").all()) await summary.click();
    },
  ],
  [
    "/committees/ways-and-means/",
    "a committee's bills, searched",
    async (p) => {
      await p.fill("#bill-q", "charter");
      await p.locator("#bill-n", { hasText: "of" }).waitFor();
    },
  ],
  [
    "/people/ruiz/",
    "a legislator's bills, searched with no match",
    async (p) => {
      await p.fill("#bill-q", "zzz");
      await p.locator("#bill-n", { hasText: "No bills match" }).waitFor();
    },
  ],
  [
    "/people/wright/",
    "a legislator's votes, searched",
    async (p) => {
      await p.fill("#vote-q", "education");
      await p.locator("#vote-n", { hasText: "of" }).waitFor();
    },
  ],
  [
    "/people/wright/",
    "a legislator's bills, all shown",
    (p) =>
      p
        .getByText(/^Show all \d+/)
        .first()
        .click(),
  ],
  [
    "/people/wright/",
    "a legislator's votes, all shown",
    (p) =>
      p
        .getByText(/^Show all \d+/)
        .last()
        .click(),
  ],
  [
    "/topics/special-education-cap/",
    "a bill's card open",
    (p) => p.locator("p a[data-card='bill:2025R1-HB2953']").first().focus(),
  ],
];
const WORKERS = 4; // pages scanned at once: GitHub's runner has 4 cores
const DESKTOP = { viewport: { width: 1280, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

/** A browser context that serves _site/ at ORIGIN and blocks every other host (analytics). */
async function loadContext(browser, options) {
  // no animations: axe would read a card's text mid fade-in as low contrast
  const context = await browser.newContext({ ...options, reducedMotion: "reduce" });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    const path = getFilePath(url.pathname);
    return existsSync(path) ? route.fulfill({ path }) : route.fulfill({ status: 404 });
  });
  return context;
}

/** Opens a page, runs the state's steps, then axe-core; returns what it found in a11y-core.js's shape. */
async function readScan(context, url, name, act) {
  const page = await context.newPage();
  await page.goto(ORIGIN + url);
  if (act) await act(page);
  await page.addScriptTag({ content: AXE });
  const found = await page.evaluate(async (tags) => {
    const r = await window.axe.run(document, {
      runOnly: { type: "tag", values: tags },
      resultTypes: ["violations", "incomplete"],
    });
    const pick = ({ id, impact, help, tags, nodes }) => ({
      id,
      impact,
      help,
      tags,
      targets: nodes.map((n) => n.target.join(" ")),
    });
    return { violations: r.violations.map(pick), incomplete: r.incomplete.map(pick) };
  }, AXE_TAGS);
  await page.close();
  return { name, ...found };
}

/** Runs every task, WORKERS at a time, and returns their results in the tasks' order. */
async function readAll(tasks) {
  const results = [];
  const queue = tasks.entries();
  // the workers share one iterator, so each takes the next task nobody has started
  const work = async () => {
    for (const [i, task] of queue) results[i] = await task();
  };
  await Promise.all(Array.from({ length: WORKERS }, work));
  return results;
}

const browser = await chromium.launch();
const tasks = [];
const desktop = await loadContext(browser, DESKTOP);
const files = readdirSync("_site", { recursive: true }).filter((f) => f.endsWith(".html"));
for (const url of buildPageUrls(files)) tasks.push(() => readScan(desktop, url, url));
const phone = await loadContext(browser, PHONE);
for (const [context, width] of [
  [desktop, "desktop"],
  [phone, "phone"],
])
  for (const [url, state, act] of STATES) tasks.push(() => readScan(context, url, `${url} (${state}, ${width})`, act));
for (const id of ["guides", "tools", "topics"])
  tasks.push(() =>
    readScan(desktop, "/topics/", `/topics/ (${id} menu open, desktop)`, (p) => p.click(`[aria-controls=menu-${id}]`)),
  );
tasks.push(() => readScan(phone, "/topics/", "/topics/ (menu open, phone)", (p) => p.click("#menu-button")));
const scans = await readAll(tasks);
await browser.close();

const report = formatReport(scans);
console.log(report.lines.join("\n"));
process.exitCode = report.failed ? 1 : 0;
