# Ways and Means is its own step, only on bills sent there

Status: accepted (2026-12-30, PR for #645; the fifth step is the maintainer's choice, Dec. 28, 2026). Adds to `20261226-1256-bills-tracker-pages.md`

## Context
A bill that died in a policy committee and one that died in Ways and Means both showed as stopped at Committee. Of 606
bills in the 2023 to 2026 sessions, 107 were sent to Ways and Means and 74 died there.

## Decision
- A bill's track gets a "Ways and Means" step, before the vote of the chamber that first sent it there. That is the first
  chamber for all but one bill (SB 819, 2023). Only the first visit is marked; the second chamber's step covers a later one.
- On a bill no other committee of its first chamber sent on (11 budget bills, such as SB 5516, 2025), the step takes
  Committee's place: a tick at Committee would name a review that didn't happen.
- A bill pulled out before Ways and Means sent it on loses the step, since a tick would say the committee had finished with it.
- Bills by step, and the list's groups, count Ways and Means apart in both chambers. "Waiting for a hearing" still counts a
  bill that Ways and Means hasn't heard. "How it ended" says a bill died there, not whether it was heard; the history does.
- The How a bill becomes law diagram names Ways and Means in the committee vote's box. Whether it gets a box is left to #597.

## Options weighed
- **A step only on bills sent there (chosen):** true for every bill, but a list mixes tracks of four and five steps.
- **Five steps on every bill:** even rows, but most bills never go there, and "not reached" would say they still could.
- **A label on the Committee step:** no new step, but the two endings keep the same shape.
- **Every visit marked:** six steps don't fit a phone, and the bill's history already lists both.

## Revisit when
Bills often go from Ways and Means to another committee (none did in these sessions; the track then shows Committee as
now and Ways and Means as done), or first go there from the second chamber.
