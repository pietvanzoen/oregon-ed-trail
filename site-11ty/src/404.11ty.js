// pattern: functional core
// GitHub Pages serves /404.html for any path with no page; links stay absolute so they work from any depth
import { renderLayout } from "./_includes/layout.js";

export const data = { permalink: "/404.html", eleventyExcludeFromCollections: true };

export function render({ archive }) {
  const body = `<p>There's no page at this address. It may have moved, or the link may have a typo.</p>
<p>Try the <a href="/">home page</a>, the <a href="/topics/">topic list</a>, the <a href="/bills/">bill tracker</a>, <a href="/people/">who decides</a> or <a href="/search/">search</a>. If a link on this site brought you here, <a href="/feedback/">tell us</a>.</p>`;
  return renderLayout({ title: "Page not found", body, cards: {}, noindex: true, menu: archive.menu });
}
