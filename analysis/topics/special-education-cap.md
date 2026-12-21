---
title: >
  The 11% special education cap in the school formula
description: >
  Oregon's school formula weights special education students up to 11% of a district's enrollment: who is
  over the cap, what waivers cover, bills to change it.
summary: >
  The State School Fund formula counts each special education student twice, but only up to 11% of a district's
  students. Most districts serve more, and state waivers cover about a third of the rest.
group: How it's shared
parent: formula
mechanisms:
  - ssf-formula
---
# The special education cap: extra weight for only 11% of a district's students

Copied values: `data/ssf_districts_2026-27.csv` (the formula calculator's district file, from the Department of
Education's estimate of 2026-27 payments). Our calculations: `derived/special_education_cap.csv`, written by
`tools/derive_special_education_cap.py`.

## Analysis

### The formula weights special education students only up to 11% of a district's enrollment

The funding formula adds 1.0 to a district's weighted student count for each student eligible for special education,
"which may not exceed 11 percent of the district's ADM without review and approval by the Department of Education"
[SRC:legislature/ors/ors327.html]. A weighted student brings the district a share of the General Purpose Grant, so a
student under the line counts twice and one above it counts once. The department figures the share from its special
education child count and each district's resident enrollment [SRC:ode/rules/oar-581-023-0100.html].

Districts above 11% can get a waiver. The department says it grants them "automatic waivers based on a formula" on
how many students it serves, how severe their needs are and how much it spends, compared with other districts, and
that a waiver may cover only a portion of the students above 11% [SRC:ode/grants/sped-funding_page.html]. Waiver weight
is paid a year late: both of the department's estimates for 2025-27 use the 2024-25 waiver basis
[SRC:ode/ssf/2026-27_ssf-estimates_2026-11-16.pdf p.1]. The High Cost Disabilities Grant is separate: $55 million a
year, prorated, for students whose services cost more than $30,000 [SRC:ode/grants/sped-funding_page.html].

Legislative staff give the reason for the cap: the double weight dates from the formula's start in 1991, and the
Legislature set the limit "to discourage school districts from 'over identifying' special education students"
[SRC:legislature/olis/2025R1/86397_hb2953-a-staff-measure-summary-house-education.pdf p.1].

### In 2026-27, 161 of 197 districts count more than 11%, and about 17,500 counted students carry no weight

By our sums from the department's November 2026 estimate, its child count of 83,581 students is 15.9% of the 526,947
students the cap is figured on [DER:special_education_cap/child_count] [DER:special_education_cap/cap_base_admr]
[DER:special_education_cap/child_count_share]. In 161 of 197 districts the count is above 11%
[DER:special_education_cap/districts_over_cap] [DER:special_education_cap/districts]. The formula weights 57,388
students under the line and 8,818 more through waivers [DER:special_education_cap/weight_under_cap]
[DER:special_education_cap/weight_waiver]. That leaves 26,193 counted students above 11%, of whom 17,527 get no weight
[DER:special_education_cap/students_above_cap] [DER:special_education_cap/students_unweighted]. The count is a
December headcount and the cap base is average enrollment, so these figures are close, not exact.

Waivers cover 33.7% of the students above 11% statewide, but the median district's waiver covers 22.4% of its own
[DER:special_education_cap/waiver_coverage_statewide] [DER:special_education_cap/waiver_coverage_median]. In 15
districts above 11%, there is no waiver weight [DER:special_education_cap/districts_over_cap_no_waiver]. A 2025 review for
the Legislature by the American Institutes for Research found the same spread for 2022-23: districts were funded for
16.5% of their students above the cap on average, from 2.6% to 75.6%
[SRC:legislature/olis/2025R1/291281_air-special-education-spending-and-funding-review.pdf p.22].

### At 2026-27 rates, the unweighted students' weight would be worth about $204 million a year

Each weighted student is worth $11,640 of General Purpose Grant in 2026-27, by our statewide average
[DER:special_education_cap/gpg_per_ext_admw]. At that rate the waiver weight carries about $102.6 million a year,
and weight for the 17,527 unweighted students would come to about $204.0 million [DER:special_education_cap/waiver_value_year]
[DER:special_education_cap/unweighted_value_year]. The largest districts have the most unweighted students: Portland
Public Schools 1,575 (about $18.3 million a year), Salem-Keizer 1,279 (about $14.9 million) and Beaverton 853 (about
$10.0 million) [DER:special_education_cap/portland_unweighted] [DER:special_education_cap/portland_unweighted_value_year]
[DER:special_education_cap/salem_keizer_unweighted] [DER:special_education_cap/salem_keizer_unweighted_value_year]
[DER:special_education_cap/beaverton_unweighted] [DER:special_education_cap/beaverton_unweighted_value_year].

These are not amounts the districts lose. The formula shares a fixed sum, so counting more students without more
money would lower every district's grant per weighted student, and districts with fewer special education students
would get less. The department's own 2024-25 figures put waiver weight at $92.6 million, and it told legislators that
districts get about 66% of what they spend on special education from their general funds back through the State
School Fund [SRC:legislature/olis/2025I1/316722_hed-high-cost-disability-fund-ode-presentation.pdf p.8].

### Bills to remove the cap stopped in the House Revenue Committee; the Governor's budget would raise it to 12%

House Bill 4079 (2024) would have removed the cap; the House Committee on Education passed it 7-0 to the Revenue
Committee [SRC:legislature/olis/2024R1/81468_hb4079-staff-measure-summary.pdf p.1], where it stayed
[SRC:legislature/bills/2024R1_HB4079_overview.html]. House Bill 2953 (2025) took the same path. The education committee
passed it 6-1 on Feb. 19, 2025, adding a General Fund appropriation with the amount left blank and a department report
on special education funding and spending due May 31, 2027
[SRC:legislature/olis/2025R1/86397_hb2953-a-staff-measure-summary-house-education.pdf p.1]
[SRC:legislature/bills/2025R1_HB2953_a-engrossed.pdf p.3]. It stayed in the House Committee on Revenue
[SRC:legislature/bills/2025R1_HB2953_overview.html].

Gov. Tina Kotek's 2027-29 budget "provides $27.0 million to increase the special education funding cap from 11% to
12%" [SRC:gov/budget/2027-29_gb_education.pdf p.2]. It doesn't say whether waiver weight would count toward the new
line. By our estimate, a 12% cap adds about 961 weights, worth about $22.4 million over two years, if it does, and about
4,936 weights, worth about $114.9 million, if waivers stay on top [DER:special_education_cap/cap12_added_toward]
[DER:special_education_cap/cap12_toward_value_biennium] [DER:special_education_cap/cap12_added_on_top]
[DER:special_education_cap/cap12_on_top_value_biennium]. The $27.0 million is closer to the first reading.

A draft bill for the 2027 session, legislative concept (LC) 1002, would go further: it strikes the special education
weight and its cap from the formula, pays special education grants by eight tiers of service intensity, and abolishes
the High Cost Disabilities Account, from July 1, 2028 [SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.1]
[SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.6]. The Joint Committee on Public Education
Appropriations asked the Quality Education Commission to itemize any cost it assumes from raising the limit, because
that can't be funded without a change in law [SRC:legislature/olis/2025I1/310959_jpea-adequacy-report.pdf p.38].

### Still to find

- How the department's waiver formula weighs severity and spending, and which districts applied: it publishes neither.
- Bills on the cap filed for the 2027 session, once they are posted in January.

## What the sources say

- **The law.** ORS 327.013 adds "1.0 for each student in average daily membership eligible for special education as a
  child with a disability under ORS 343.035, which may not exceed 11 percent of the district's ADM without review and
  approval by the Department of Education" [SRC:legislature/ors/ors327.html].
- **The rule.** Districts get one additional weight for children with disabilities "who comprise up to 11 percent of
  the district's ADM"; the department figures the share from the Special Education Child Count and resident ADM.
  Districts may apply for an exception; the Superintendent may allow "all or a portion" of the weight over 11% after a
  review committee's recommendations; a decision may be appealed to the State Board; applications are due six months
  after the year closes and payments come in the next school year's May 15 payment [SRC:ode/rules/oar-581-023-0100.html].
- **The department's page.** It says the Legislature allowed it "to grant automatic waivers based on a formula to
  those districts that have an above average number of IEP students and costs", that the waiver "is dependent on the
  severity (number) of its IEP population and the amount of money it spends on special education", and that a district
  "may only get to count a portion of those students above its 11% cap". The High Cost Disabilities Grant is "currently
  $55 Million each year", for students with more than $30,000 a year in special education costs, prorated to the money
  available [SRC:ode/grants/sped-funding_page.html].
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
- **The AIR review (Feb. 2025).** For 2022-23, the department granted 88% of districts a waiver; districts were funded
  on average for 16.5% of their students above the cap, from 2.6% to 75.6%
  [SRC:legislature/olis/2025R1/291281_air-special-education-spending-and-funding-review.pdf p.22].
- **COSA (Dec. 10, 2024).** The Coalition of Oregon School Administrators wrote that the waiver "does not completely
  fill the gap between the 11% Special Education Cap and full funding ODE estimates it covers about 36.9% of funding
  needs" [SRC:legislature/olis/2023I1/287214_cosa-11pct-sped-cap-waiver.pdf p.1].
- **House Bill 4079 (2024).** Removed the cap and added a weight for homeless students; House Education passed it 7-0
  on Feb. 7, 2024, to Revenue; issues discussed included the "Possibility of overidentification of students for special
  education if cap were removed" [SRC:legislature/olis/2024R1/81468_hb4079-staff-measure-summary.pdf p.1]. OLIS lists
  it in the House Committee on Revenue [SRC:legislature/bills/2024R1_HB4079_overview.html].
- **House Bill 2953 (2025).** As introduced, it removed the cap [SRC:legislature/bills/2025R1_HB2953_introduced.pdf p.1].
  House Education voted 6-1 on Feb. 19, 2025, "Do pass with amendments and be referred to Revenue and then to Ways and
  Means"; the amendment added an unspecified General Fund appropriation and a department report comparing special
  education funding and spending in 2023-25 and 2025-27 [SRC:legislature/olis/2025R1/86397_hb2953-a-staff-measure-summary-house-education.pdf p.1].
  The A-engrossed text leaves the appropriation blank and sets the report's deadline at May 31, 2027
  [SRC:legislature/bills/2025R1_HB2953_a-engrossed.pdf p.3]. OLIS lists it in the House Committee on Revenue, with
  Ways and Means as a later referral [SRC:legislature/bills/2025R1_HB2953_overview.html].
- **The Governor's budget (Dec. 1, 2026).** "The budget also provides $27.0 million to increase the special education
  funding cap from 11% to 12%, recognizing the costs of serving students with disabilities"
  [SRC:gov/budget/2027-29_gb_education.pdf p.2].
- **LC 1002 (draft dated Nov. 24, 2026).** Establishes a Special Education and Related Services Account, directs the
  State Board to develop tiers of intensity for special education grants, abolishes the High Cost Disabilities Account
  and takes effect July 1, 2028 [SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.1]; its
  amendment to ORS 327.013 strikes the 1.0 weight and the 11% limit
  [SRC:legislature/olis/2025I1/318680_lc1002-special-education-grants.pdf p.6].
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
| Enrollment the cap is figured on (ADMr) | 526,947 | derived | [DER:special_education_cap/cap_base_admr] |
| Child count as a share of that enrollment | 15.9% | derived | [DER:special_education_cap/child_count_share] |
| Weight under the 11% line | 57,388 | derived | [DER:special_education_cap/weight_under_cap] |
| Waiver weight above 11% | 8,818 | derived | [DER:special_education_cap/weight_waiver] |
| All special education weight as a share of enrollment | 12.6% | derived | [DER:special_education_cap/weighted_share] |
| Districts above 11% | 161 | derived | [DER:special_education_cap/districts_over_cap] |
| Districts above 11% with no waiver weight | 15 | derived | [DER:special_education_cap/districts_over_cap_no_waiver] |
| Districts with waiver weight | 157 | derived | [DER:special_education_cap/districts_with_waiver] |
| Counted students above 11% | 26,193 | derived | [DER:special_education_cap/students_above_cap] |
| Counted students above 11% with no weight | 17,527 | derived | [DER:special_education_cap/students_unweighted] |
| Waiver weight as a share of students above 11%, statewide | 33.7% | derived | [DER:special_education_cap/waiver_coverage_statewide] |
| The same share in the median district above 11% | 22.4% | derived | [DER:special_education_cap/waiver_coverage_median] |
| General Purpose Grant per extended weighted student, statewide | $11,640 | derived | [DER:special_education_cap/gpg_per_ext_admw] |
| Waiver weight's General Purpose Grant, a year (estimate) | $102.6M | est | [DER:special_education_cap/waiver_value_year] |
| Weight for the unweighted students, a year (estimate) | $204.0M | est | [DER:special_education_cap/unweighted_value_year] |
| Added weight at 12%, waivers on top (estimate) | 4,936 | est | [DER:special_education_cap/cap12_added_on_top] |
| Added weight at 12%, waivers toward the cap (estimate) | 961 | est | [DER:special_education_cap/cap12_added_toward] |
| Value at 12%, waivers on top, two years (estimate) | $114.9M | est | [DER:special_education_cap/cap12_on_top_value_biennium] |
| Value at 12%, waivers toward the cap, two years (estimate) | $22.4M | est | [DER:special_education_cap/cap12_toward_value_biennium] |
| Portland: unweighted students | 1,575 | derived | [DER:special_education_cap/portland_unweighted] |
| Portland: their weight, a year (estimate) | $18.3M | est | [DER:special_education_cap/portland_unweighted_value_year] |
| Salem-Keizer: unweighted students | 1,279 | derived | [DER:special_education_cap/salem_keizer_unweighted] |
| Salem-Keizer: their weight, a year (estimate) | $14.9M | est | [DER:special_education_cap/salem_keizer_unweighted_value_year] |
| Beaverton: unweighted students | 853 | derived | [DER:special_education_cap/beaverton_unweighted] |
| Beaverton: their weight, a year (estimate) | $10.0M | est | [DER:special_education_cap/beaverton_unweighted_value_year] |
