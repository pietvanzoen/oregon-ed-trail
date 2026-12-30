// The version on each asset's address, so a new page never runs with an old stylesheet or script (asset-versions.js)
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { buildAssetVersions, patchAssetLinks } from "../src/_includes/asset-versions.js";

const FILES = {
  "site.css": "a{}",
  "page.js": 'import { x } from "./core.js";\nimport "./side.js";\n/** @typedef {import("./core.js").T} T */\n',
  "core.js": 'import { y } from "./base.js";\nexport const x = y;\n',
  "base.js": "export const y = 1;\n",
  "side.js": "x();\n",
};
const versions = (files) =>
  Object.fromEntries(Object.entries(buildAssetVersions(files)).map(([k, v]) => [k, v.version]));

describe("an asset's version", () => {
  it("changes with the file, and with any script it loads, however deep", () => {
    const before = versions(FILES);
    const changed = (name, text) => {
      const after = versions({ ...FILES, [name]: text });
      return Object.keys(FILES).filter((k) => after[k] !== before[k]);
    };
    assert.deepEqual(changed("site.css", "b{}"), ["site.css"]);
    assert.deepEqual(changed("base.js", "export const y = 2;\n"), ["page.js", "core.js", "base.js"]);
    assert.deepEqual(changed("base.js", FILES["base.js"]), []);
  });
  it("is on the scripts a script loads, and nowhere else in it", () => {
    const out = buildAssetVersions(FILES);
    assert.equal(
      out["page.js"].text,
      `import { x } from "./core.js?v=${out["core.js"].version}";\nimport "./side.js?v=${out["side.js"].version}";\n/** @typedef {import("./core.js").T} T */\n`,
    );
    assert.equal(out["base.js"].text, FILES["base.js"]);
  });
  it("can't be made for a missing script or for scripts that load each other", () => {
    assert.throws(() => buildAssetVersions({ "a.js": 'import "./b.js";' }), /a\.js loads \.\/b\.js, which isn't in/);
    assert.throws(
      () => buildAssetVersions({ "a.js": 'import "./b.js";', "b.js": 'import "./a.js";' }),
      /a\.js > b\.js > a\.js/,
    );
  });
  it("covers every import in the site's own scripts", () => {
    const dir = new URL("../src/assets/", import.meta.url);
    const out = buildAssetVersions(
      Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(new URL(f, dir), "utf8")])),
    );
    const plain = Object.entries(out).filter(([, { text }]) =>
      /["'`]\.\/[\w-]+\.js["'`]/.test(text.replace(/\/\*\*.*?\*\//gs, "")),
    );
    assert.deepEqual(
      plain.map(([f]) => f),
      [],
    );
  });
});

describe("a page's asset links", () => {
  const out = { "site.css": { version: "abc" }, "a.svg": { version: "def" } };
  it("get the version, for any kind of file", () =>
    assert.equal(
      patchAssetLinks('<link href="/assets/site.css"><img src="/assets/a.svg"><a href="/about/">', out),
      '<link href="/assets/site.css?v=abc"><img src="/assets/a.svg?v=def"><a href="/about/">',
    ));
  it("fail on a file that isn't there", () =>
    assert.throws(() => patchAssetLinks('<script src="/assets/gone.js">', out), /\/assets\/gone\.js/));
});
