# A flow diagram's box can carry a "stop" line inside it

Status: accepted (2026-12-24, PR #590)

## Context
The "How a bill moves" diagram needs to show where a bill can stop (no committee vote by the deadline, a failed
floor vote, a veto). The flow renderer drew only boxes and box-to-box arrows. Each stop point needs its own citation,
like every box and arrow.

## Decision
A flow box may have `stop` (`label`, `cite`): a smaller, muted line drawn inside the box under a thin rule, listed under
the box in the text version and the step cards. `check_citations.py` requires both keys; a stop can't be `open`.
A grey octagon mark (`stop` in icons.js; the icon exception is in `site-11ty/design/README.md`) hangs left of each stop line. Where a box has two ways out (amended or not), each arrow into the next row may carry a short `tag` ("if amended"), drawn beside its head (between boxes side by side it would cover them), so the branch shows on the diagram and not only in the text version. The boxes in a group share one label area above the tallest stop, so their labels line up, and same-row arrows meet the boxes at its middle. An arrow to the next row still
leaves from the box's bottom edge, just under the stop line; the rule above the stop line keeps the two apart.

## Options weighed
- **A line inside the box** (chosen): arrows never cross it, the layout code only grows the box, and it works in every
  row.
- **A dead-end branch drawn under the box**, as in printed explainers: clearer at a glance, but an arrow leaving the
  box's bottom for the next row runs through the branch, so arrows would need new routing.
- **Extra "stops" boxes and arrows with no code change:** doubles the rows and needs a dead-end style the renderer
  doesn't have, so a stop would look like a step.

## Revisit when
A diagram needs a stop that leads somewhere (a bill revived), or readers miss the stop lines.
