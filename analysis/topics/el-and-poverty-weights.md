---
title: >
  English learner and poverty weights in the formula
description: >
  Oregon's school funding formula gives extra for English learners and students in poverty; by our estimate, doubling the
  poverty weight would move $28 million.
summary: >
  Oregon's school funding formula gives extra money for English learners and for students counted in poverty, based on
  Census data. A 2025 study for the Legislature found state and local spending per student barely changes with district poverty.
group: How it's shared
parent: formula
mechanisms:
  - ssf-formula
---
# English learner and poverty weights in the formula

Our calculations: `derived/el_and_poverty_weights.csv`, written by
`tools/derive_el_and_poverty_weights.py` from the Oregon Department of Education's Nov. 16, 2026, estimate of 2026-27 (`data/ssf_districts_2026-27.csv`).

## Analysis

Oregon's funding formula shares state and local school money among districts. It gives a district extra for each
English learner and each student counted in poverty. Even with that extra, a 2025 study for the Legislature by
the American Institutes for Research (AIR) found that state and local spending per student barely changes with a district's poverty rate [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.20].

### English learners and students in poverty count extra

The formula pays each district by its number of students and counts some students as more than one, because they need more
services and their schools may cost more to run [SRC:fiscal/lro/2026-02_basic-facts.pdf p.59]. That extra is called a
weight. State law adds 0.5 for each student in an English language learner program. It adds 0.25 for each student from
a family in poverty, each student in foster care and each child in a state-recognized facility because of neglect or a
juvenile court case ("neglected and delinquent children" in the law) [SRC:legislature/ors/ors327.html]. For the
2026-27 school year, that comes to about $5,819 more [DER:el_and_poverty_weights/el_extra_per_student] for each English learner and $2,909
[DER:el_and_poverty_weights/poverty_extra_per_student] for each student counted in poverty.

The poverty count rests on U.S. Census Bureau data [SRC:legislature/ors/ors327.html], at 100% of the federal poverty level
[SRC:legislature/olis/2025I1/317452_hed-new-mexico-family-income-index-staff-chart.pdf p.1]. In 2026-27 it counts 11.0% of
resident students [DER:el_and_poverty_weights/poverty_share_admr]. The Oregon Department of Education's own measure for
tracking results, which counts students whose families get benefits such as food assistance, put about a third, 33.4%, in
poverty in 2024-25 [SRC:ode/qec/2026_qem_report.pdf p.20].

Two other state grants use a poverty weight of 0.5: the Student Investment Account's grants to districts and the Statewide
Education Initiatives Account's payments to education service districts [SRC:legislature/ors/ors327.html].

### State and local money barely rises with poverty

Higher-poverty districts don't get much more state and local money per student than other districts, and the neediest are
furthest from what the 2025 study says they need. AIR, which did that study for the Legislature's research office,
reported three findings that point the same way:

- State and local spending per student barely moved with district Census child poverty in 2022-23 (a correlation of
  0.005) [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.20], and AIR concluded that the distribution "is not
  progressive enough with regards to student needs" [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.47].
- AIR sorted districts into five groups by economic need. In 2022-23, the group with the least need would have needed
  $2,702 more per student from state and local sources, on average, to reach its target. The group with the most need
  would have needed $7,992 more [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42]. The target is one standard deviation above
  Oregon's average outcomes [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36].
- Its companion report found Oregon's state and local funding regressive by poverty since 2013-14 on one national
  measure, meaning higher-poverty districts got less per student on average [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.34].

These findings cover more than the formula: AIR counts all current spending from state and local sources
[SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42], which by our reading includes money outside the formula that
also follows poverty, such as the Student Investment Account's grants. They don't say what the poverty weight should be. AIR
measures need with an index that mixes Census poverty, neighborhood income, regional wages and the shares of Hispanic and
Black students [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.13] [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.27],
while the formula counts students.

The Education Law Center, a school-funding advocacy group, grades states on how their state and local funding varies
with Census poverty. In its 2026 report, on 2024 data, it predicted that an Oregon district with 30% Census poverty
gets 5% less state and local money per student than a district with 5% Census poverty. The report ranked Oregon 37th of
48 and graded it F [SRC:orgs/elc/2026-11_making-the-grade-2026.pdf p.19].

### The English learner weight is close to a study's estimate

The 2025 AIR study also estimated how much more districts with English learners need to spend to reach its target for student
results [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.35] [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36]. By our comparison, the formula's extra is close to that estimate in a
district with an average share of English learners, and lower in one with many.

Extra per student, for every $100 in a district with no English learners:

| English learners | Formula adds | AIR estimate |
|---|---|---|
| 10% | $5.00 [DER:el_and_poverty_weights/el_formula_uplift_10] | $5.30 [DER:el_and_poverty_weights/el_air_uplift_10] |
| 25% | $12.50 [DER:el_and_poverty_weights/el_formula_uplift_25] | $13.90 [DER:el_and_poverty_weights/el_air_uplift_25] |
| 45% | $22.50 [DER:el_and_poverty_weights/el_formula_uplift_45] | $26.40 [DER:el_and_poverty_weights/el_air_uplift_45] |

### Oregon uses one flat weight for each group

AIR's 2024 50-state summary lists 45 states that add money for economically disadvantaged students and 48 for English
learners. For each group, 19 states use a single weight or dollar amount, and Oregon is on both lists
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10] [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.11].
Some states, such as Nebraska and New Jersey, give more per student where poverty is more concentrated
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10]. Oregon's formula doesn't
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.35].

### Doubling the poverty weight would shift money among districts

Raising the poverty weight from 0.25 to 0.5 without adding money would raise 90 districts' grants
[DER:el_and_poverty_weights/sb401_districts_up] by about $28.0 million in all [DER:el_and_poverty_weights/sb401_gain_m] and lower
103 others' [DER:el_and_poverty_weights/sb401_districts_down] by about $27.0 million [DER:el_and_poverty_weights/sb401_loss_m],
compared with current law. That is our estimate, using the department's 2026-27 total, student counts and local revenue. Gains
exceed losses mainly because about $1.3 million would come from students the department funds outside its district-by-district
estimates [DER:el_and_poverty_weights/sb401_outside_m].

See what each district would gain or lose in the
[formula calculator, with the poverty weight set to 0.5](/tools/formula-calculator/?poverty=0.5).

- **Who gains:** as a rough guide, districts where more than about 11.0% of resident students are counted in poverty
  [DER:el_and_poverty_weights/sb401_break_even_share]. The largest gain would be David Douglas School District's, $2.02 million
  [DER:el_and_poverty_weights/sb401_top_gain_m].
- **Who loses:** districts below that share, because the amount per weighted student would fall from $11,638
  [DER:el_and_poverty_weights/per_weighted_student] to $11,388 [DER:el_and_poverty_weights/sb401_per_weighted_student]. The
  largest loss would be Beaverton School District's, $4.09 million [DER:el_and_poverty_weights/sb401_top_loss_m].
- **What it would cost to avoid losses:** at most about $170 million more state money in 2026-27 to keep the amount per
  weighted student where it is [DER:el_and_poverty_weights/sb401_added_cost_m], or about $27.0 million to make up only the
  losing districts' losses [DER:el_and_poverty_weights/sb401_loss_m].

### Bills to double the poverty weight have died in committee

Three bills in [our sources](/sources/) would have raised the poverty weight, and none passed. Senate Bill 401 (2025) would have
doubled it and left the weights for foster care and for children in state-recognized facilities at 0.25 [SRC:legislature/bills/2025R1_SB401_introduced.pdf p.2]. In 2021, House Bill 2501 proposed the
same doubling [SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.2], and Senate Bill 444 would have doubled the
other two weights too [SRC:legislature/bills/2021R1_SB444_introduced.pdf p.2]. All three were
still in committee when their sessions adjourned [SRC:legislature/bills/2025R1_SB401_history.json]
[SRC:legislature/bills/2021R1_HB2501_history.json] [SRC:legislature/bills/2021R1_SB444_history.json].

The debate is over new money and how much of the formula to change. In July 2026 The Oregonian reported that Rep. Zach Hudson,
D-District 49 (Troutdale, Fairview, Wood Village, Gresham, Portland) [SRC:legislature/members/hudson.html], favors a full rewrite
over fixing the poverty count alone and aims for legislation in 2027 [NEWS:NEWS-20260709-oregonian-1]. The Coalition of Oregon School Administrators said similar past bills
stalled without new money to soften losses for low-poverty districts [NEWS:NEWS-20260709-oregonian-1].

Another idea is to count more students at the current weight. A Salem-Keizer model the newspaper described would count every
student matched to enrollment in benefit programs, with no added money. It would lower the base amount by about $400 per student. Six districts,
Salem-Keizer and Reynolds among them, would each gain $1.5 million to $2.7 million, while Portland would lose nearly $5
million and Beaverton nearly $7 million [NEWS:NEWS-20260709-oregonian-1].

The Legislature decides: the weights are in state law [SRC:legislature/ors/ors327.html], so changing them takes a bill. The
2027 session begins Jan. 19, 2027 [SRC:legislature/ors/ors171.html].

### Still to find

- Bills on the weights filed for the 2027 session, once they are posted in January. The [2027 bills page](/bills/2027/)
  lists the drafts posted so far, and will list education bills as they come in.
- How far the formula's poverty count falls short of the department's own count in each district.
- The size of other states' weights, beyond the few AIR describes.

## What the sources say

### The weights in law

- The Legislative Revenue Office's 2026 overview: "To recognize that some students need more school services and that
  their schools may face higher costs, the formula assigns weights to certain students". The State School Fund provides about 67% of
  formula operating revenue and local revenues about 32%, with property taxes the primary local source
  [SRC:fiscal/lro/2026-02_basic-facts.pdf p.59].
- ADMw adds "0.5 for each student in average daily membership eligible for and enrolled in an English language learner
  program" and 0.25 times the sum of students from families in poverty (as the department determines under State Board
  rules that use Census Bureau poverty data, district student data and other data), students in foster care and
  children in state-recognized facilities because of neglect or a juvenile court case [SRC:legislature/ors/ors327.html].
- The target grant per weighted student is $4,500, raised or lowered by $25 for each year a district's average teacher
  experience is above or below the statewide average [SRC:legislature/ors/ors327.html].
- The total extra weight for any student may not exceed 2.0, not counting the weights for poverty, foster care, children in state-recognized facilities and small schools
  [SRC:legislature/ors/ors327.html].
- Student Investment Account grants use ADMw "except that the additional amount allowed for students who are in
  poverty families ... shall be 0.5" [SRC:legislature/ors/ors327.html]; so do the Statewide Education Initiatives
  Account's payments to education service districts [SRC:legislature/ors/ors327.html].
- A Legislative Policy and Research Office chart for the House Education Committee (Sept. 8, 2026) contrasts the
  formula's poverty weight (Census data only, 100% of the federal poverty level, used to distribute funding) with the
  department's Students Experiencing Poverty measure (direct certification of program enrollment, 130% to 200% of the
  federal poverty level, used to track outcomes)
  [SRC:legislature/olis/2025I1/317452_hed-new-mexico-family-income-index-staff-chart.pdf p.1].
- The department's 2024-25 breakdown of weighted students: English learners 30,167 (4.55%), poverty 15,946 (2.41%),
  foster 588 (0.09%) [SRC:gov/racial-justice-council/2026-04-27_education-committee-minutes-and-materials.pdf p.29].
- The 2026 Quality Education Model report: English learners in programs "receive additional 0.5 weight in the State
  School Fund distribution formula to provide specialized language development support"
  [SRC:ode/qec/2026_qem_report.pdf p.27]; under the 2022 definition, 33.4% of enrolled students experience poverty
  [SRC:ode/qec/2026_qem_report.pdf p.20].

### The AIR studies for the Legislature

- Cost study: the English learner raw weight is 1.682 and the economic disadvantage index's 1.452 in the model for
  the higher target [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.34]; effective weight = raw weight raised
  to the district's share, so 10% English learners gives 1.053, "5.3% more per pupil"
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.35]. AIR recommends the base and weights for the target of
  one standard deviation above the statewide average [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36].
- AIR's first predicted economic disadvantage index combines the income-to-poverty ratio, the Census poverty rate and
  a wage index; its second "adds the share of school enrollment that is Hispanic and the share of school enrollment that
  is Black" [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.13]. The cost model uses the preferred index, the
  measure "that accounts for race" [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.22]
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.27].
- Correlation of state and local spending per pupil with district Census child poverty: 0.005
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.20]. "In general, the current funding model in Oregon does
  not appear to lead to substantial differentiation in state and local expenditures per pupil" by economic need
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.21].
- Enrollment data came from the department, broken out by English learners and other groups
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.6].
- "Actual spending is defined as current per-pupil spending from state and local sources"
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42].
- Average additional funding needed: $2,702 per pupil in the lowest fifth of districts by economic need, $7,992 in the
  highest [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42]. "The results also suggest that the distribution
  of funding is not progressive enough with regards to student needs and other district characteristics"
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.47].
- The Quality Education Model "does not offer recommendations on a particular formula"
  [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.43].
- Funding alternatives report: 45 states adjust for economically disadvantaged or at-risk students; 19 with a single
  weight or dollar amount, Oregon among them, and 20 with multiple weights [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10];
  48 adjust for English learners, Oregon among 19 with a single weight [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.11].
  Some states use a sliding scale, giving more aid per student where poverty is more concentrated (Nebraska, New
  Jersey) [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10].
  California's concentration grant adds 65% of the base grant for each student above 55% at-risk
  [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10]. Under the expiring formula AIR describes, Colorado's at-risk weight ran 1.12 to 1.30 by
  concentration [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.22]; its English learner weight was 1.08
  [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.23].
- Its comparison table lists Oregon's economic disadvantage weight as "Weight = 1.5" and English learners as "Weight =
  1.5" [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.28]. AIR's formula review lists 0.25 for students
  in families experiencing poverty and 0.50 for English learners
  [SRC:legislature/olis/2025R1/292380_air-current-formula-review.pdf p.15].
- On the School Finance Indicators Database's measure, Oregon's funding has been regressive by poverty since 2013-14,
  "meaning higher poverty districts on average receive less state and local funding per pupil"
  [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.34]. "Oregon’s school funding system also does not
  account for the concentration of student populations" [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.35].
  "State policymakers will ultimately need to decide whether and how best to incorporate these factors"
  [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.36].

### Other states and national rankings

- The Education Law Center's Making the Grade 2026 ranks states by predicted state and local funding in a
  high-poverty district (30% Census poverty) against a low-poverty one (5%) [SRC:orgs/elc/2026-11_making-the-grade-2026.pdf p.19]
  [SRC:orgs/elc/making-the-grade-2026.html];
  states at least 5% lower are "regressive" [SRC:orgs/elc/making-the-grade-2026.html]. Oregon: low-poverty $19,367,
  high-poverty $18,374, -5%, 37th, grade F, regressive [SRC:orgs/elc/2026-11_making-the-grade-2026.pdf p.19].
- The report notes Oregon and Pennsylvania use the Census Small Area Income and Poverty Estimates to allocate
  supplemental funding for students in poverty [SRC:orgs/elc/2026-11_making-the-grade-2026.pdf p.6].

### Bills to double the poverty weight

- The Legislature's history of each bill ends with "In committee upon adjournment": SB 401 on June 27, 2025
  [SRC:legislature/bills/2025R1_SB401_history.json], HB 2501 [SRC:legislature/bills/2021R1_HB2501_history.json] and SB 444
  [SRC:legislature/bills/2021R1_SB444_history.json] on June 26, 2021. SB 401 had a public hearing on March 19 and a work
  session on April 9, 2025 [SRC:legislature/bills/2025R1_SB401_history.json].
- The 2027 session convenes Jan. 19, 2027 [SRC:legislature/ors/ors171.html].
- SB 401 (2025), sponsored by Sen. Fred Girod [SRC:legislature/members/senators-all.html]: "Increases the weight allotted for children in poverty"
  [SRC:legislature/bills/2025R1_SB401_introduced.pdf p.1]; changes "[0.25] 0.5" for students from families in poverty and
  keeps 0.25 for foster care and for children in state-recognized facilities [SRC:legislature/bills/2025R1_SB401_introduced.pdf p.2].
  Current location: in Senate Committee, Senate Committee On Education [SRC:legislature/bills/2025R1_SB401_overview.html].
- The Legislative Fiscal Office's April 9, 2025 statement on SB 401 is "for the purpose of transmitting the measure from
  the Senate Committee on Education to the Joint Committee on Ways and Means"; "A more complete fiscal analysis on the
  measure will be prepared as the measure is considered in the Joint Committee on Ways and Means"
  [SRC:fiscal/lfo/2025-04-09_sb401-fiscal-impact.pdf p.1]. The Legislative Revenue Office's statement says the bill
  "will have impact on State School Fund distributions" [SRC:fiscal/lro/2025-03-21_sb401-revenue-impact.pdf p.1].
- HB 2501 (2021), sponsored by Representatives Neron, Campos and Ruiz and Representatives Hudson, McLain and Wilde,
  "Increases formula weight for students in poverty families" [SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.1],
  changing "[0.25] 0.5" [SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.2];
  current location: in House Committee, House Committee On Rules [SRC:legislature/bills/2021R1_HB2501_overview.html].
- SB 444 (2021), sponsored by Sen. Knopp, "Increases formula weight for students in poverty families, in foster homes
  and in certain state-recognized facilities" [SRC:legislature/bills/2021R1_SB444_introduced.pdf p.1], changing
  "[0.25] 0.5" for all three [SRC:legislature/bills/2021R1_SB444_introduced.pdf p.2]; current
  location: in Senate Committee, Senate Committee On Finance and Revenue [SRC:legislature/bills/2021R1_SB444_overview.html].

### Members named on this page

- Rep. Ruiz, D-District 50 [SRC:legislature/members/ruiz.html]; Rep. Hudson, D-District 49
  [SRC:legislature/members/hudson.html].
- Hudson chaired the House Committee on Education
  [SRC:legislature/appointments/2026-01-23_house-committee-assignments.pdf p.2]. The appointments for 2027 that the speaker
  nominee made on Dec. 18, 2026, effective once the House elects him speaker, don't name him to the House P-12
  Education Committee; they name him to Ways and Means and its Education Subcommittee [SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.1]
  [SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.3] [SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.4].

### The Oregonian's July 2026 report

- The Oregonian (July 9, 2026) reports that some experts and Rep. Hudson favor a full rewrite rather than fixing the
  poverty count alone, and that his goal is legislation in 2027 with changes in effect by 2029-30 [NEWS:NEWS-20260709-oregonian-1].
- It says Oregon spends about $11,200 on a student with no special needs whose teachers' experience matches state
  averages and adds about $2,800, a 25% boost, for a student recognized as being from a family in poverty. It reports a Salem-Keizer model in
  which adding all directly certified students at that extra amount, at the same total, would reduce the base by about $400 per student;
  Salem-Keizer, Medford, Springfield, Reynolds, Gresham and David Douglas would gain $1.5 million to $2.7 million, while
  Portland and Beaverton would lose nearly $5 million and $7 million [NEWS:NEWS-20260709-oregonian-1].
- The Coalition of Oregon School Administrators' deputy executive director said similar past bills stalled without new
  money to soften losses for low-poverty districts, the article reports [NEWS:NEWS-20260709-oregonian-1].

## Derived figures

| Figure | Value | Tag |
|---|---|---|
| English learners, 2026-27 | 57,645 | [DER:el_and_poverty_weights/el_students] |
| Students counted in poverty, 2026-27 | 57,941 | [DER:el_and_poverty_weights/poverty_students] |
| Share of resident students counted in poverty | 11.0% | [DER:el_and_poverty_weights/poverty_share_admr] |
| English learners as a share of resident students | 10.9% | [DER:el_and_poverty_weights/el_share_admr] |
| Share of weighted count from the English learner weight | 4.4% | [DER:el_and_poverty_weights/el_share_admw] |
| Share of weighted count from the poverty weight | 2.2% | [DER:el_and_poverty_weights/poverty_share_admw] |
| Formula money following the English learner weight (est.) | $336 million | [DER:el_and_poverty_weights/el_gpg_m] |
| Formula money following the poverty weight (est.) | $168 million | [DER:el_and_poverty_weights/poverty_gpg_m] |
| Per weighted student at the statewide target | $11,638 | [DER:el_and_poverty_weights/per_weighted_student] |
| Extra per English learner | $5,819 | [DER:el_and_poverty_weights/el_extra_per_student] |
| Extra per student counted in poverty | $2,909 | [DER:el_and_poverty_weights/poverty_extra_per_student] |
| Largest poverty addition, districts of 1,000+ | 7.7% | [DER:el_and_poverty_weights/poverty_uplift_max] |
| Poverty addition, all districts together | 2.7% | [DER:el_and_poverty_weights/poverty_uplift_statewide] |
| English learners 10%: formula / AIR (est.) | 5.0% / 5.3% | [DER:el_and_poverty_weights/el_formula_uplift_10] [DER:el_and_poverty_weights/el_air_uplift_10] |
| English learners 25%: formula / AIR (est.) | 12.5% / 13.9% | [DER:el_and_poverty_weights/el_formula_uplift_25] [DER:el_and_poverty_weights/el_air_uplift_25] |
| English learners 45%: formula / AIR (est.) | 22.5% / 26.4% | [DER:el_and_poverty_weights/el_formula_uplift_45] [DER:el_and_poverty_weights/el_air_uplift_45] |
| SB 401: districts gaining / losing (est.) | 90 / 103 | [DER:el_and_poverty_weights/sb401_districts_up] [DER:el_and_poverty_weights/sb401_districts_down] |
| SB 401: total gains / losses (est.) | $28.0 million / $27.0 million | [DER:el_and_poverty_weights/sb401_gain_m] [DER:el_and_poverty_weights/sb401_loss_m] |
| SB 401: money released by students funded outside the district pages (est.) | $1.3 million | [DER:el_and_poverty_weights/sb401_outside_m] |
| SB 401: formula rise in $0-grant districts, not paid out (est.) | $0.2 million | [DER:el_and_poverty_weights/sb401_floor_m] |
| SB 401: per weighted student (est.) | $11,388 | [DER:el_and_poverty_weights/sb401_per_weighted_student] |
| SB 401: extra per student counted in poverty (est.) | $5,694 | [DER:el_and_poverty_weights/sb401_poverty_extra_per_student] |
| SB 401: added state money to keep the amount per weighted student, at most (est.) | $170 million | [DER:el_and_poverty_weights/sb401_added_cost_m] |
| SB 401: David Douglas (largest gain) (est.) | $2.02 million | [DER:el_and_poverty_weights/sb401_top_gain_m] |
| SB 401: Beaverton's loss, the largest (est.) | $4.09 million | [DER:el_and_poverty_weights/sb401_top_loss_m] |
| SB 401: Reynolds (est.) | $1.56 million; $121 per weighted student | [DER:el_and_poverty_weights/sb401_reynolds_gain_m] [DER:el_and_poverty_weights/sb401_reynolds_gain_per_admw] |
| SB 401: Salem-Keizer (est.) | $1.95 million; $42 per weighted student | [DER:el_and_poverty_weights/sb401_salem_keizer_gain_m] [DER:el_and_poverty_weights/sb401_salem_keizer_gain_per_admw] |
| SB 401: Portland's loss (est.) | $2.75 million; $53 per weighted student | [DER:el_and_poverty_weights/sb401_portland_loss_m] [DER:el_and_poverty_weights/sb401_portland_loss_per_admw] |
| Share counted in poverty: Reynolds / Salem-Keizer / Portland | 17.3% / 13.3% / 8.4% | [DER:el_and_poverty_weights/reynolds_poverty_share_admr] [DER:el_and_poverty_weights/salem_keizer_poverty_share_admr] [DER:el_and_poverty_weights/portland_poverty_share_admr] |
| SB 401: rough break-even poverty share (est.) | 11.0% | [DER:el_and_poverty_weights/sb401_break_even_share] |
