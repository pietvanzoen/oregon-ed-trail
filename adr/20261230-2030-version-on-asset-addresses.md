# The build puts a version on every asset's address

Status: accepted (2026-12-30, PR #689)

## Context
GitHub Pages tells browsers to keep every file for ten minutes (`cache-control: max-age=600`), and we can't change that
header. The addresses in `/assets/` never changed, so a reader who came back just after a deploy got the new page with the
stylesheet they had saved: the vote badges of #684 showed unstyled on the maintainer's phone. An old script with a new
page, or a new script loading an old helper, could break the search or the calculator the same way.

## Decision
`asset-versions.js` adds `?v=` and eight characters of the file's SHA-256 to every `/assets/` link in the built pages and to
every script a script loads. A script's version covers the scripts it loads. The files keep their names. `eleventy --serve`
skips it. Pagefind's own files in `/pagefind/` are left out: they come from the library. One gap stays: a page saved before a deploy can still load a newer file, because the host ignores the query.

## Options weighed
- **A version per file, in the query (chosen):** a file is downloaded again only when it changes. About 35 lines, no dependency.
- **One version for the whole build:** simpler, but every deploy, content-only ones included, would download everything again.
- **The version in the file's name:** the usual form for hosts that keep files for a year, but a page saved from before a
  deploy would then ask for files that no longer exist. Its gain: GitHub's servers ignore the query when they keep their own copy, so
  the query relies on them dropping that copy at each deploy, which we haven't confirmed.
- **An import map in each page instead of rewriting the scripts:** leaves the scripts alone, but adds a list of every script to every page,
  and older browsers ignore it.
- **A bundler:** does this and more, but is a dependency and a build step for a site whose scripts are served as written.

## Revisit when
The site moves to a host where we set the headers (#615), or a script needs `import()`.
