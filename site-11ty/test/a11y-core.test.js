import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPageUrls, formatReport, getFilePath } from "../a11y-core.js";

const contrast = { id: "color-contrast", impact: "serious", help: "Contrast", tags: ["wcag2aa"], targets: ["p"] };
const region = { id: "region", impact: "moderate", help: "Landmarks", tags: ["best-practice"], targets: [".hero"] };

describe("formatReport", () => {
  it("passes with no findings", () =>
    assert.deepEqual(formatReport([{ name: "/", violations: [], incomplete: [] }]), {
      failed: 0,
      lines: ["1 scans: 0 WCAG violations, 0 best-practice rules"],
    }));

  it("fails on a WCAG violation and only lists a best-practice one", () => {
    const report = formatReport([{ name: "/a/", violations: [region, contrast], incomplete: [] }]);
    assert.equal(report.failed, 1);
    assert.deepEqual(report.lines, [
      "FAIL /a/: color-contrast (serious) Contrast: p",
      "best practice: region (moderate) Landmarks, in 1 scans: /a/",
      "1 scans: 1 WCAG violations, 1 best-practice rules",
    ]);
  });

  it("shows three elements and counts the rest", () => {
    const many = { ...contrast, targets: ["a", "b", "c", "d", "e"] };
    const [line] = formatReport([{ name: "/", violations: [many], incomplete: [] }]).lines;
    assert.equal(line, "FAIL /: color-contrast (serious) Contrast: a, b, c and 2 more");
  });

  it("lists a best-practice rule once, with its first three scans", () => {
    const scans = ["/a/", "/b/", "/c/", "/d/"].map((name) => ({ name, violations: [region], incomplete: [] }));
    assert.deepEqual(formatReport(scans).lines, [
      "best practice: region (moderate) Landmarks, in 4 scans: /a/, /b/, /c/ and 1 more",
      "4 scans: 0 WCAG violations, 1 best-practice rules",
    ]);
  });

  it("sums what axe can't decide by rule across scans", () => {
    const scans = [
      { name: "/a/", violations: [], incomplete: [{ ...contrast, targets: ["x", "y"] }] },
      { name: "/b/", violations: [], incomplete: [contrast] },
    ];
    const report = formatReport(scans);
    assert.equal(report.failed, 0);
    assert.equal(
      report.lines[0],
      "needs review: color-contrast on 3 elements in 2 scans (axe can't decide; check by eye)",
    );
  });
});

describe("buildPageUrls", () => {
  it("serves a folder's index.html at the folder and any other file at its own path, sorted", () =>
    assert.deepEqual(buildPageUrls(["topics/index.html", "index.html", "404.html"]), ["/", "/404.html", "/topics/"]));
});

describe("getFilePath", () => {
  it("serves a folder's index.html", () => assert.equal(getFilePath("/topics/"), "_site/topics/index.html"));
  it("serves a file as itself, decoded", () => assert.equal(getFilePath("/assets/a%20b.js"), "_site/assets/a b.js"));
});
