// pattern: functional core
// Without a version, a new page can run with a saved old stylesheet or script (adr/20261230-2030-version-on-asset-addresses.md)
import { createHash } from "node:crypto";

// shortcut: not `import("./x.js")`, which only type comments use; the test on the site's own scripts catches a new one
const IMPORT = /\b(from|import) "\.\/([^"]+)"/g;

// { name: { text, version } } from { name: text }: a script's version covers the scripts it loads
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

// shortcut: only href="" and src=""; a srcset, or a url() in site.css, would keep a plain address, so add it here first
export function patchAssetLinks(html, assets) {
  return html.replace(/\b(href|src)="\/assets\/([^"?#]+)"/g, (_, attr, name) => {
    if (!assets[name]) throw new Error(`No file for /assets/${name}`);
    return `${attr}="/assets/${name}?v=${assets[name].version}"`;
  });
}
