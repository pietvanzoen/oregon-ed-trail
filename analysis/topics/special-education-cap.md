---
title: >
  The 11% special education cap in the school formula
description: >
  Oregon's school formula weights students in special education up to 11% of a district's enrollment: how many
  districts are over, what waivers cover, the bills.
summary: >
  The State School Fund formula counts each student in special education twice, but only up to 11% of a district's
  students. Most districts have more. State waivers let some of those extra students count twice, but not all.
group: How it's shared
parent: formula
mechanisms:
  - ssf-formula
---
# The special education cap: extra weight for up to 11% of a district's students

Copied values: `data/ssf_districts_2026-27.csv` (the formula calculator's district file, from the Department of
Education's estimate of 2026-27 payments). Our calculations: `derived/special_education_cap.csv`, written by
`tools/derive_special_education_cap.py`.

## Analysis

### Special education weight stops at 11% without a waiver

The funding formula adds 1.0 to a district's weighted student count for each student eligible for special education,
"which may not exceed 11 percent of the district's ADM without review and approval by the Department of Education"
[SRC:legislature/ors/ors327.html]. So unless the department approves more, a district's students in special education count extra only up to 11% of its
students: that is the 11% cap. Each weighted student brings the district a share of the General
Purpose Grant, the main part of its formula money, so a student in special education under the cap counts twice and one
above it counts once.

To find where the cap falls, the department compares two numbers. One is its special education child count: the
students ages 5 to 21 receiving special education services on Dec. 1. The other is the district's resident
enrollment: the students who live in the district, averaged over the school year [SRC:ode/rules/oar-581-023-0100.html]
[SRC:ode/accountability/statewide-annual-report-card_page.html] [SRC:legislature/ors/ors327.html].

Districts where students in special education are more than 11% of resident enrollment can get a waiver, the department's approval to weight some students above the cap. The department
says it grants "automatic waivers based on a formula" to districts with an above-average number of students in special
education and above-average special education costs, compared with the rest of the state. It says a waiver may cover
only a portion of the students above 11% [SRC:ode/grants/sped-funding_page.html]. High-cost disability grants are
separate: $55 million a year, prorated, for students whose special education costs are more than $30,000 a year [SRC:ode/grants/sped-funding_page.html].

Legislative staff give the reason for the cap: the double weight dates from the formula's start in 1991, and the
Legislature set the limit "to discourage school districts from 'over identifying' special education students"
[SRC:legislature/olis/2025R1/86397_hb2953-a-staff-measure-summary-house-education.pdf p.1]. The Coalition of Oregon
School Administrators wrote in December 2024 that the waiver "does not completely fill the gap" between the cap and full
funding [SRC:legislature/olis/2023I1/287214_cosa-11pct-sped-cap-waiver.pdf p.1].

### Most districts are over the 11% cap

In 2026-27, students in special education are more than 11% of enrollment in 161 of 197 districts, by our count from
the Oregon Department of Education's estimates
[DER:special_education_cap/districts_over_cap] [DER:special_education_cap/districts]. In those districts, 26,193
counted students are above the 11% cap, and 17,527 of them get no special education weight
[DER:special_education_cap/students_above_cap] [DER:special_education_cap/students_unweighted]. These figures are close, not exact: the
child count is the department's estimate of a headcount on one day, Dec. 1, while enrollment is an average over the school year.

Statewide, students in special education are about 15.9% of resident enrollment: 83,581 in the child count, out of
526,947 [DER:special_education_cap/child_count_share] [DER:special_education_cap/child_count]
[DER:special_education_cap/cap_base_admr]. Those are our sums from the department's November 2026 estimate for
2026-27. The cap applies to each district separately: 11% of its enrollment now, and 12% under Gov. Tina Kotek's
2027-29 budget [SRC:legislature/ors/ors327.html] [SRC:gov/budget/2027-29_gb_education.pdf p.2]. Counting waivers, the formula weights students in special education equal to
12.6% of enrollment statewide [DER:special_education_cap/weighted_share].

<!-- site: visual special-education-weight-split -->

The estimate carries 8,818 waiver weights, based on the department's 2024-25 waivers
[DER:special_education_cap/weight_waiver] [SRC:ode/ssf/2026-27_ssf-estimates_2026-11-16.pdf p.1]. They cover 33.1% of
the students above 11% statewide, and 22.4% of them in the median district above 11%
[DER:special_education_cap/waiver_coverage_statewide] [DER:special_education_cap/waiver_coverage_median]. In 15
districts above 11%, there is no waiver weight [DER:special_education_cap/districts_over_cap_no_waiver].

Our 33.1% and 22.4% shares count students. A 2025 review for the Legislature by the American Institutes for Research found that in 2022-23
districts with a waiver were funded on average for 16.5% of their students above the cap
[SRC:legislature/olis/2025R1/291281_air-special-education-spending-and-funding-review.pdf p.22]. That is an average
over districts, not a statewide share, and for an earlier year. The coalition
reported a department estimate that waivers cover about 36.9% of funding needs, a different measure
[SRC:legislature/olis/2023I1/287214_cosa-11pct-sped-cap-waiver.pdf p.1].

The [formula calculator](/tools/formula-calculator/) lists each district's child count, its weight under 11% and its
waiver weight.

### What weight for the unweighted students would be worth

At 2026-27 rates, weight for the 17,527 unweighted students [DER:special_education_cap/students_unweighted] would come to
about $204.0 million a year, by our estimate, 2.7% of all districts' General Purpose Grants [DER:special_education_cap/unweighted_value_year]
[DER:special_education_cap/unweighted_value_share]. That is roughly what removing the cap would add, if the Legislature
added the money. The statewide estimate uses $11,640 of General Purpose Grant per weighted student, our statewide average
[DER:special_education_cap/gpg_per_ext_admw]; the district amounts use each district's own grant. Portland Public Schools has 1,575
unweighted students, about $18.3 million a year [DER:special_education_cap/portland_unweighted]
[DER:special_education_cap/portland_unweighted_value_year]. Salem-Keizer has 1,279, about $14.9 million, and Beaverton
853, about $10.0 million [DER:special_education_cap/salem_keizer_unweighted]
[DER:special_education_cap/salem_keizer_unweighted_value_year] [DER:special_education_cap/beaverton_unweighted]
[DER:special_education_cap/beaverton_unweighted_value_year].

These are not amounts the districts lose. The formula divides "the total sum of money available"
[SRC:legislature/ors/ors327.html], so counting more students without more money would lower every district's grant per
weighted student, and districts with fewer students in special education would get less.

The department told legislators in June 2026 that in 2024-25, districts' State School Fund revenue for special
education came to about 66% of the special education spending they reported in their general funds
[SRC:legislature/olis/2025I1/316722_hed-high-cost-disability-fund-ode-presentation.pdf p.8].

### Bills to remove the cap died; 2027 proposals would raise or replace it

No bill to remove the cap has passed. House Bill 4079 (2024) would have removed it; the House Committee on Education
passed it 7-0 to the Revenue Committee [SRC:legislature/olis/2024R1/81468_hb4079-staff-measure-summary.pdf p.1]. It was still there when the
session adjourned on March 7, 2024, so it died [SRC:legislature/bills/2024R1_HB4079_history.json]. House Bill 2953 (2025) took the same path. The
education committee passed it 6-1 on Feb. 19, 2025 [SRC:legislature/olis/2025R1/86397_hb2953-a-staff-measure-summary-house-education.pdf p.1],
and it was still in the House Committee on Revenue when the session adjourned on June 27, 2025 [SRC:legislature/bills/2025R1_HB2953_history.json].

Kotek's 2027-29 budget "provides $27.0 million to increase the special education funding cap from 11% to
12%" [SRC:gov/budget/2027-29_gb_education.pdf p.2]. It doesn't say whether waiver weight would count toward the new
cap. By our estimate, a 12% cap would add about 961 weighted students, worth about $22.4 million over two years, if
waiver weight counts toward the new cap [DER:special_education_cap/cap12_added_toward]
[DER:special_education_cap/cap12_toward_value_biennium]. If waivers stay on top, a 12% cap would add about 4,936 weighted
students, worth about $114.9 million over two years [DER:special_education_cap/cap12_added_on_top] [DER:special_education_cap/cap12_on_top_value_biennium].
Both assume each year looks like 2026-27. By our reading, the $27.0 million is closer to the first estimate, which is also the
reading the [formula calculator](/tools/formula-calculator/) uses.

A draft bill for the 2027 session, legislative concept 1002, would strike the special education weight and its cap from
the formula [SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.6]. In their place it would pay
special education grants by eight tiers of service intensity, and it would abolish the High Cost Disabilities Account.
All of it would take effect July 1, 2028 [SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.1].
Sen. Janeen Sollman, D-District 15 (Forest Grove, Cornelius, Hillsboro, Rock Creek), submitted it to the Senate
Interim Committee on Education as meeting material for its Dec. 2, 2026 hearing; the draft itself names no sponsor [SRC:legislature/olis/2025I1/2026-12-02_sed_meeting-documents.json]
[SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.1].

The Legislature decides. Changing the 11% cap in ORS 327.013 [SRC:legislature/ors/ors327.html] takes a bill, and
paying for more weight without lowering every district's grant per weighted student takes more State School Fund
money. The 2027 session begins Jan. 19, 2027 [SRC:legislature/ors/ors171.html].

### Still to find

- How the department's waiver formula weighs severity and spending: it publishes each district's waiver weight but not
  the formula.
- Whether districts still apply for the exceptions described in the department's administrative rule on the cap, or get
  only the automatic waivers.
- Bills on the cap filed for the 2027 session, once they are posted in January.

## What the sources say

- **The law.** ORS 327.013 adds "1.0 for each student in average daily membership eligible for special education as a
  child with a disability under ORS 343.035, which may not exceed 11 percent of the district's ADM without review and
  approval by the Department of Education" [SRC:legislature/ors/ors327.html].
- **The rule.** Districts get one additional weight for children with disabilities "who comprise up to 11 percent of
  the district's ADM"; the department figures the share from the Special Education Child Count and resident enrollment.
  Districts may apply for an exception; the Superintendent may allow "all or a portion" of the weight over 11% after a
  review committee's recommendations; a decision may be appealed to the State Board; applications are due six months
  after the year closes and payments come in the next school year's May 15 payment [SRC:ode/rules/oar-581-023-0100.html].
- **The department's page.** It says the Legislature allowed it "to grant automatic waivers based on a formula to
  those districts that have an above average number of IEP students and costs", that the waiver "is dependent on the
  severity (number) of its IEP population and the amount of money it spends on special education", and that a district
  "may only get to count a portion of those students above its 11% cap". The High Cost Disabilities Grant is "currently
  $55 Million each year", for students with more than $30,000 a year in special education costs, prorated to the money
  available [SRC:ode/grants/sped-funding_page.html].
- **The child count.** Districts report the count of students ages 5-21 with an Oregon eligibility for special
  education and a current plan who "are receiving services on December 1"
  [SRC:ode/accountability/statewide-annual-report-card_page.html].
- **The department's estimates.** The 2026-27 estimate of Nov. 16, 2026, lists "11% Cap Waiver Basis: 2024-25"
  [SRC:ode/ssf/2026-27_ssf-estimates_2026-11-16.pdf p.1]. Each district's breakout shows its child count, "IEP Students
  capped at 11% of District ADMr" and "Students on IEP Above 11% of ADMr"; Portland's shows 7,551, 4,582.72 and 1,393.70
  [SRC:ode/ssf/2026-27_admw-breakout_2026-11-16.pdf p.165].
- **The department, June 2026.** For 2024-25, at an average of $10,500 per weighted student: 58,833 weights under 11%
  ($617.7 million), 8,818 cap waiver weights ($92.6 million) and $55.0 million of High Cost Disability grants. Districts
  "receive approximately 66% of what they spend on special education when comparing the revenues from the State School
  Fund to expenditures reported under their General Fund" [SRC:legislature/olis/2025I1/316722_hed-high-cost-disability-fund-ode-presentation.pdf p.8].
- **Why the cap exists.** House Education staff: the double weight "has been in effect since the establishment of the
  formula in 1991 and is based on an estimated average cost"; "The legislature established this limit to discourage
  school districts from 'over identifying' special education students and receiving more state aid than is warranted"
  [SRC:legislature/olis/2025R1/86397_hb2953-a-staff-measure-summary-house-education.pdf p.1]. House Revenue staff: the
  Legislature "wanted to avoid creating a complicated weighting scheme that would encourage districts to classify
  students in categories that generated more funds" [SRC:legislature/olis/2025R1/294514_hb2953-a-staff-measure-summary-house-revenue.pdf p.1].
- **The American Institutes for Research review (Feb. 2025).** For 2022-23, the department granted 88% of districts a waiver; districts were funded
  on average for 16.5% of their students above the cap, from 2.6% to 75.6%
  [SRC:legislature/olis/2025R1/291281_air-special-education-spending-and-funding-review.pdf p.1]
  [SRC:legislature/olis/2025R1/291281_air-special-education-spending-and-funding-review.pdf p.22].
- **The Coalition of Oregon School Administrators (Dec. 10, 2024).** It wrote that the waiver "does not completely
  fill the gap between the 11% Special Education Cap and full funding ODE estimates it covers about 36.9% of funding
  needs" [SRC:legislature/olis/2023I1/287214_cosa-11pct-sped-cap-waiver.pdf p.1].
- **House Bill 4079 (2024).** Removed the cap and added a weight for homeless students; House Education passed it 7-0
  on Feb. 7, 2024, to Revenue; issues discussed included the "Possibility of overidentification of students for special
  education if cap were removed" [SRC:legislature/olis/2024R1/81468_hb4079-staff-measure-summary.pdf p.1]. The Oregon
  Legislative Information System's last action for it is "In committee upon adjournment" [SRC:legislature/bills/2024R1_HB4079_history.json].
- **House Bill 2953 (2025).** As introduced, it removed the cap [SRC:legislature/bills/2025R1_HB2953_introduced.pdf p.1].
  House Education voted 6-1 on Feb. 19, 2025, "Do pass with amendments and be referred to Revenue and then to Ways and
  Means"; the amendment added an unspecified General Fund appropriation and a department report comparing special
  education funding and spending in 2023-25 and 2025-27 [SRC:legislature/olis/2025R1/86397_hb2953-a-staff-measure-summary-house-education.pdf p.1].
  The A-engrossed text leaves the appropriation blank and sets the report's deadline at May 31, 2027
  [SRC:legislature/bills/2025R1_HB2953_a-engrossed.pdf p.3]. It was referred to Revenue and then Ways and Means; its last action is "In committee upon adjournment"
  [SRC:legislature/bills/2025R1_HB2953_history.json].
- **The Governor's budget (Dec. 1, 2026).** "The budget also provides $27.0 million to increase the special education
  funding cap from 11% to 12%, recognizing the costs of serving students with disabilities"
  [SRC:gov/budget/2027-29_gb_education.pdf p.2].
- **LC 1002 (draft dated Nov. 24, 2026).** Establishes a Special Education and Related Services Account, directs the
  State Board to develop tiers of intensity for special education grants, abolishes the High Cost Disabilities Account
  and takes effect July 1, 2028 [SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.1]; its
  amendment to ORS 327.013 strikes the 1.0 weight and the 11% limit
  [SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.6].
- **The 2027 session** begins Jan. 19, 2027 [SRC:legislature/ors/ors171.html].
- **The Joint Committee on Public Education Appropriations (Nov. 19, 2025).** "Assumptions in the QEM related to
  increasing the weighting limit should be clearly itemized, as these assumptions cannot be funded without an
  accompanying policy measure" [SRC:legislature/olis/2025I1/310959_jpea-adequacy-report.pdf p.38].

## Derived figures

Our own sums, shares and estimates; methods, inputs and assumptions are in `derived/special_education_cap.csv`. All come
from the department's Nov. 16, 2026 estimate of 2026-27 payments, through `data/ssf_districts_2026-27.csv`.
Estimates ("est") rest on the assumptions listed there.

| Figure | Value | Kind | Tag |
|---|---|---|---|
| School districts | 197 | derived | [DER:special_education_cap/districts] |
| Special education child count | 83,581 | derived | [DER:special_education_cap/child_count] |
| Resident enrollment the 11% is measured against (ADMr) | 526,947 | derived | [DER:special_education_cap/cap_base_admr] |
| Child count as a share of that enrollment | 15.9% | derived | [DER:special_education_cap/child_count_share] |
| Weight under the 11% cap | 57,388 | derived | [DER:special_education_cap/weight_under_cap] |
| Waiver weight above 11% | 8,818 | derived | [DER:special_education_cap/weight_waiver] |
| All special education weight as a share of enrollment | 12.6% | derived | [DER:special_education_cap/weighted_share] |
| Districts above 11% | 161 | derived | [DER:special_education_cap/districts_over_cap] |
| Districts above 11% with no waiver weight | 15 | derived | [DER:special_education_cap/districts_over_cap_no_waiver] |
| Districts with waiver weight | 157 | derived | [DER:special_education_cap/districts_with_waiver] |
| Counted students above 11% | 26,193 | derived | [DER:special_education_cap/students_above_cap] |
| Counted students above 11% with no weight | 17,527 | derived | [DER:special_education_cap/students_unweighted] |
| Counted students above 11% that waiver weight covers | 8,666 | derived | [DER:special_education_cap/students_waiver_covered] |
| Counted students weighted under 11% | 57,388 | derived | [DER:special_education_cap/students_weighted_under] |
| Share of the child count weighted under 11% | 68.7% | derived | [DER:special_education_cap/count_share_weighted_under] |
| Share of the child count weighted through a waiver | 10.4% | derived | [DER:special_education_cap/count_share_waiver] |
| Share of the child count with no weight | 21.0% | derived | [DER:special_education_cap/count_share_unweighted] |
| Students above 11% that waiver weight covers, statewide | 33.1% | derived | [DER:special_education_cap/waiver_coverage_statewide] |
| The same share in the median district above 11% | 22.4% | derived | [DER:special_education_cap/waiver_coverage_median] |
| General Purpose Grant per extended weighted student, statewide | $11,640 | derived | [DER:special_education_cap/gpg_per_ext_admw] |
| Waiver weight's General Purpose Grant, a year (estimate) | $102.6 million | est | [DER:special_education_cap/waiver_value_year] |
| Weight for the unweighted students, a year (estimate) | $204.0 million | est | [DER:special_education_cap/unweighted_value_year] |
| That weight as a share of all districts' General Purpose Grants (estimate) | 2.7% | est | [DER:special_education_cap/unweighted_value_share] |
| Added weight at 12%, waivers on top (estimate) | 4,936 | est | [DER:special_education_cap/cap12_added_on_top] |
| Added weight at 12%, waivers toward the cap (estimate) | 961 | est | [DER:special_education_cap/cap12_added_toward] |
| Value at 12%, waivers on top, two years (estimate) | $114.9 million | est | [DER:special_education_cap/cap12_on_top_value_biennium] |
| Value at 12%, waivers toward the cap, two years (estimate) | $22.4 million | est | [DER:special_education_cap/cap12_toward_value_biennium] |
| Portland: unweighted students | 1,575 | derived | [DER:special_education_cap/portland_unweighted] |
| Portland: their weight, a year (estimate) | $18.3 million | est | [DER:special_education_cap/portland_unweighted_value_year] |
| Salem-Keizer: unweighted students | 1,279 | derived | [DER:special_education_cap/salem_keizer_unweighted] |
| Salem-Keizer: their weight, a year (estimate) | $14.9 million | est | [DER:special_education_cap/salem_keizer_unweighted_value_year] |
| Beaverton: unweighted students | 853 | derived | [DER:special_education_cap/beaverton_unweighted] |
| Beaverton: their weight, a year (estimate) | $10.0 million | est | [DER:special_education_cap/beaverton_unweighted_value_year] |
