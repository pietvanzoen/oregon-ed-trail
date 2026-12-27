// pattern: functional core
// What's new (analysis/updates.csv): the links to the pages a row names, for the What's new page and the home page's cards.

import { LINKS } from "./entities.js";

// A row's page column as Markdown links: file[#section] under analysis/, or a site address in LINKS, split by ";"
export function formatUpdateLinks({ entities, FILE_ENTITY }, pages) {
  return pages
    .split(";")
    .map((page) => page.trim())
    .filter(Boolean)
    .map((page) => {
      const [file, section] = page.split("#");
      const entity = entities[FILE_ENTITY[file]];
      const [title, url] = entity ? [entity.title, entity.url] : LINKS[file] || [];
      if (!url) throw new Error(`analysis/updates.csv: ${file} has no page`);
      return `[${title[0].toUpperCase()}${title.slice(1)}](${url}${section ? `#${section}` : ""})`;
    })
    .join(", ");
}
