# A line chart may have a second view behind a switch (`alt_view`)

Status: accepted (2026-12-19, PR #512). Extends [20261205-1430-line-charts.md](20261205-1430-line-charts.md).

## Context
The staff salaries chart (#288) first shipped as two visuals: salaries before inflation and after it. Each visual has
its own page, so a reader landing on the first one saw salaries rising every year with no sign that, after inflation,
they dipped and ended near where they started. The maintainer asked (on PR #512) for one chart with a switch.

## Decision
A line visual may have an `alt_view`: a `label`, an optional `subtitle` and its own one to four `series`, checked like
the first view's. A `view_label` names the first view; both labels are at most 24 characters. The site draws two radio
buttons styled as a switch and shows one view at a time with CSS (`:has`), no script; the first view shows first, and
a browser without `:has` shows only the first. Both views share one scale, so switching moves the lines, not the axis.
The text version has a table per view, and the notes cover both.

## Options weighed
- **One chart with a switch** (chosen): the two views can't be separated. Costs: one more line-chart field and a
  scale set by the higher view, so the lower view's lines sit lower in the plot.
- **Two charts whose notes point to each other** (tried first on PR #512): each chart's own page still shows one
  view, and a link in the notes is easy to miss.
- **A rule that the two must sit together on a page**: covers the topic page, not each chart's own page.
- **Both sets of lines on one plot**: eight lines, past the four the line rules allow.

## Revisit when
A chart needs more than two views, or readers miss the switch.
