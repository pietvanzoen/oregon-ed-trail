# Bar charts put each label on its bar, so the bars sit together

Status: accepted (2026-12-26, PR #604, issue #607). Amends [20261202-2144-simpler-bar-charts.md](20261202-2144-simpler-bar-charts.md).

## Context
Each bar had its label on a line above it. That line pushed the bars apart, so they were hard to compare, and a long chart
filled several phone screens. The maintainer asked for bars next to each other and compared mockups on a phone and a desktop:
four layouts, then six styles of the one picked.

## Decision
- In a chart with no stacked bar, the label sits on its bar, rows are 2px apart and equally high (a label that wraps
  must not make its bar thicker), and the values share a column on the right. The bar is pale with a dark foot line,
  so the text keeps its contrast and the bar's end stays easy to see.
- The foot line is slate for budgeted, blue for proposed and deep blue for an estimate, whose fill is the one stacked
  charts use. The label still names the kind of figure.
- No gridlines: every bar carries its value, and lines would run through the labels. The longest bar fills its column and
  every bar starts at zero.
- A value leaves out its unit when the unit line above names it ("Billions of dollars"). Screen readers still get it.
- A chart with a stacked bar keeps labels above and gridlines, because its parts are listed under each bar. `broad`,
  `added` and `part-1` to `part-4` are only for a chart with a stacked bar, and the check says so.
- It is a table in the HTML, one row per bar, with ARIA roles because the CSS lays it out as one grid. Every bar shares one
  scale and one thickness.

## Options weighed
Where the label goes:
- **On a pale bar with a dark line under it** (chosen): the closest rows, and the text stays one colour. A label longer than its
  bar runs past the end, onto white.
- **On the bar in the old, dark colours**: the same space, but a long label changes from white to dark at the bar's end,
  sometimes inside a letter.
- **In a column at the left**: the easiest to read on a wide screen, but on a phone the names take over a third of the
  width, so they wrap and the bars shrink.
- **Upright columns with a numbered list**: close heights, but readers look up each number, and the list takes back the space.

How the bar looks:
- **Pale with a foot line** (chosen).
- **Pale with no line**: calmer, but the ends are softer.
- **Stripes on an estimate**: marks it by pattern as well as colour, but stripes mean `broad` in a stacked chart on the
  same page (Quality Education Model), and they run behind the text. The maintainer first saw them in the mockup and
  then chose the plain fill.
- **Thick line under the name**: the clearest names, but thin bars.
- **Foot line with a dot at the end**: the easiest ends to compare, but one more shape in each row.
- **Darker bars for the ones the title names**: shows the point at once, but someone must choose the bars in each chart.
- **Site blue**: blue already means a proposed figure.

## Revisit when
A chart needs `broad` or `added` on a bar of its own, or readers can't tell an estimate from a budgeted figure.
