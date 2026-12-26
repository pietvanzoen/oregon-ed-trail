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

// The states a page script makes, which a scan of the built HTML can't reach. Add one when a page gains a control,
// card or view (.claude/rules/code.md, "Linters"). Each runs at desktop and phone width.
const STATES = [
  ["/search/?q=state+school+fund", "search results", (p) => p.locator("#search-results a").first().waitFor()],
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
];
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

const browser = await chromium.launch();
const scans = [];
const desktop = await loadContext(browser, DESKTOP);
const files = readdirSync("_site", { recursive: true }).filter((f) => f.endsWith(".html"));
for (const url of buildPageUrls(files)) scans.push(await readScan(desktop, url, url));
const phone = await loadContext(browser, PHONE);
for (const [context, width] of [
  [desktop, "desktop"],
  [phone, "phone"],
])
  for (const [url, state, act] of STATES) scans.push(await readScan(context, url, `${url} (${state}, ${width})`, act));
scans.push(await readScan(phone, "/topics/", "/topics/ (menu open, phone)", (p) => p.click("#menu-button")));
await browser.close();

const report = formatReport(scans);
console.log(report.lines.join("\n"));
process.exitCode = report.failed ? 1 : 0;
