// pattern: functional core
// A version, made from a file's contents, on the address of each file in /assets/ ("site.css?v=3f9a1c0b"). Browsers keep a
// file for ten minutes, so without it a page from a new deploy can run with the last one's stylesheet or scripts
// (adr/20261230-2030-version-on-asset-addresses.md). eleventy.config.js reads and writes the files.
import { createHash } from "node:crypto";

// A script loading another, with or without names. shortcut: not a call, `import("./x.js")`, which only type comments
// use; the test on the site's own scripts fails when one slips past
const IMPORT = /\b(from|import) "\.\/([^"]+)"/g;

// { name: { text, version } } for { name: text }. A script's version covers the scripts it loads, whose versions are
// written into its text
export function buildAssetVersions(files) {
  const out = {};
  const add = (name, path) => {
    if (path.includes(name)) throw new Error(`Scripts that load each other: ${[...path, name].join(" > ")}`);
    if (out[name]) return out[name];
    const text = name.endsWith(".js")
      ? files[name].replace(IMPORT, (_, word, dep) => {
          if (!(dep in files)) throw new Error(`${name} loads ./${dep}, which isn't in assets/`);
          return `${word} "./${dep}?v=${add(dep, [...path, name]).version}"`;
        })
      : files[name];
    out[name] = { text, version: createHash("sha256").update(text).digest("hex").slice(0, 8) };
    return out[name];
  };
  for (const name of Object.keys(files)) add(name, []);
  return out;
}

// A page's links to /assets/, each with its file's version
export function patchAssetLinks(html, assets) {
  return html.replace(/\b(href|src)="\/assets\/([^"?#]+)"/g, (_, attr, name) => {
    if (!assets[name]) throw new Error(`No file for /assets/${name}`);
    return `${attr}="/assets/${name}?v=${assets[name].version}"`;
  });
}
