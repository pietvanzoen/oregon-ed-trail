---
title: >
  English learner and poverty weights in the formula
description: >
  Oregon's school funding formula weights English learners and poor students; by our estimate, doubling the poverty
  weight would move $28 million among districts.
summary: >
  Oregon's school funding formula gives extra money for English learners and for students in poor families, as Census
  data estimate them. A 2025 study for the Legislature found state and local spending per student barely changes with district poverty.
group: How it's shared
parent: formula
mechanisms:
  - ssf-formula
---
# English learner and poverty weights in the formula

Our calculations: `derived/el_and_poverty_weights.csv`, written by
`tools/derive_el_and_poverty_weights.py` from the Oregon Department of Education's Nov. 16, 2026, estimate of 2026-27 (`data/ssf_districts_2026-27.csv`).

## Analysis

### The formula adds half a student for each English learner and a quarter for each student counted in poverty

The formula shares money by each district's weighted count: its students, plus extra for some of them. State law adds
0.5 for each student in an English language learner program, and 0.25 for each student the Oregon Department of
Education counts in a poverty family, each child in foster care and each child in a facility for neglected and
delinquent children [SRC:legislature/ors/ors327.html]. The poverty count rests on U.S. Census Bureau data
[SRC:legislature/ors/ors327.html], at 100% of the federal poverty level
[SRC:legislature/olis/2025I1/317452_hed-new-mexico-family-income-index-staff-chart.pdf p.1].

In the department's 2026-27 estimate, the weights for 57,645 English learners [DER:el_and_poverty_weights/el_students] and 57,941
students counted in poverty [DER:el_and_poverty_weights/poverty_students] account for 4.4% [DER:el_and_poverty_weights/el_share_admw] and 2.2%
[DER:el_and_poverty_weights/poverty_share_admw] of all districts' weighted count.

In dollars, the 2026-27 formula amount per weighted student is $11,638 [DER:el_and_poverty_weights/per_weighted_student], before each
district's teacher experience adjustment [SRC:legislature/ors/ors327.html]. So each English learner brings about $5,819 more
[DER:el_and_poverty_weights/el_extra_per_student] and each student counted in poverty about $2,909 more
[DER:el_and_poverty_weights/poverty_extra_per_student]. By our rough estimate, that is about $336 million [DER:el_and_poverty_weights/el_gpg_m] and
$168 million [DER:el_and_poverty_weights/poverty_gpg_m] of 2026-27 formula money, state and local together; the estimate counts only
2026-27 students.

In 2026-27 the formula counts 11.0% of resident students in poverty [DER:el_and_poverty_weights/poverty_share_admr]. The department's
own measure for tracking results, which counts students whose families get benefits such as food assistance, put
about a third, 33.4%, in poverty in 2024-25 [SRC:ode/qec/2026_qem_report.pdf p.20]. The two count different things.

Two other state grants use a poverty weight of 0.5 instead of 0.25: the Student Investment Account's grants
to districts [SRC:legislature/ors/ors327.html] and the Statewide Education Initiatives Account's payments to education
service districts [SRC:legislature/ors/ors327.html].

### A cost study's English learner figure is near the formula's where English learners are few and higher where they are many

The American Institutes for Research (AIR) cost study for the Legislature's research office, January 2025, estimated
what each district would need to reach an outcome target AIR recommends: one standard deviation above Oregon's
average [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36].

By our comparison, AIR's English learner figure and the formula's are close where English learners are few, and
AIR's is higher where they are many. In a district where 10% of students are English learners and no other weights
apply, the formula adds 5.0% per student
[DER:el_and_poverty_weights/el_formula_uplift_10] and AIR's model 5.3% [DER:el_and_poverty_weights/el_air_uplift_10]; at 25%, 12.5%
[DER:el_and_poverty_weights/el_formula_uplift_25] and 13.9% [DER:el_and_poverty_weights/el_air_uplift_25]; at 45%, 22.5% [DER:el_and_poverty_weights/el_formula_uplift_45]
and 26.4% [DER:el_and_poverty_weights/el_air_uplift_45]. In a district that also has other weights, the formula's English learner
addition stays the same in students, so it is a smaller share of the district's total. AIR's weights multiply together
[SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36], so by our reading AIR's English learner percentage would be further above the formula's there.

### State and local money in Oregon does not rise much with poverty

For poverty, no figure-for-figure comparison is possible: AIR measures need with an index that mixes Census poverty,
neighborhood income, regional wages and the shares of Hispanic and Black students [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.13]
[SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.27], while the formula counts students. AIR's findings show state and local money in Oregon that does not rise much with poverty:

- State and local spending per student barely moved with district Census child poverty in 2022-23 (a correlation of
  0.005) [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.20], and AIR concluded that the distribution "is not
  progressive enough with regards to student needs" [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.47].
- AIR estimated that in 2022-23, districts in the fifth with the least economic need would have needed $2,702 more
  per student from state and local sources, on average, to reach its target, and those in the neediest fifth $7,992
  more [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42].
- Its companion report found Oregon's state and local funding regressive by poverty since 2013-14 on one national
  measure, and noted the formula adds nothing for a high concentration of need
  [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.34] [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.35].

AIR's $2,702 and $7,992 gaps compare actual 2022-23 spending with a
statistical estimate of what its chosen target would cost, while the 0.005 correlation measures only what districts spent. And the findings cover more
than the formula: AIR's spending figures are current spending from state and local sources
[SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42], which by our reading includes money outside the formula
that also follows poverty, such as the Student Investment Account's grants.

### Most states weight both groups; Oregon uses one flat weight for each

AIR's 2024 50-state summary lists 45 states that add money for economically disadvantaged students and 48 for English
learners. For each group, 19 states use a single weight or dollar amount, and Oregon is on both lists [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10]
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.11]. Twenty states use several weights for poverty.
Some states, such as Nebraska and New Jersey, use a sliding scale that gives more per student where poverty is more
concentrated
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10].

The Education Law Center, a school-funding advocacy group, grades states on how their state and local funding varies
with Census poverty. In its 2026 report, on 2024 data, it predicted that an Oregon district with 30% Census poverty
gets 5% less state and local money per student than one with 5%, ranked Oregon 37th of 48
and graded it F [SRC:orgs/elc/2026-11_making-the-grade-2026.pdf p.19]. Like the national measure in AIR's companion report, the
Education Law Center's counts all state and local money, not only the formula.

### By our estimate, doubling the poverty weight would move about $28 million among districts

By our estimate, doubling the poverty weight at the same 2026-27 total would raise 90 districts' grants
[DER:el_and_poverty_weights/sb401_districts_up] by about $28.0 million in all [DER:el_and_poverty_weights/sb401_gain_m] and lower
103 others' [DER:el_and_poverty_weights/sb401_districts_down] by about $27.0 million [DER:el_and_poverty_weights/sb401_loss_m],
compared with current law's 0.25 weight. Gains exceed losses because the
lower amount per weighted student also applies to students the department funds outside its district-by-district
estimates, which moves about $1.3 million [DER:el_and_poverty_weights/sb401_outside_m] from them to districts. And about
$0.2 million [DER:el_and_poverty_weights/sb401_floor_m] of the higher formula amounts goes to districts whose local taxes
already cover their formula amount, so their grants don't change. Senate Bill 401 (2025) would have made that change, raising the poverty weight from
0.25 to 0.5 and leaving foster care and neglected and delinquent children at 0.25
[SRC:legislature/bills/2025R1_SB401_introduced.pdf p.2]. The Legislature's site lists it as still in the Senate
Committee on Education [SRC:legislature/bills/2025R1_SB401_overview.html]. Two 2021 bills proposed the same doubling and
also stayed in committee: House Bill 2501 [SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.1]
[SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.2] [SRC:legislature/bills/2021R1_HB2501_overview.html], and
Senate Bill 444, which also doubled the foster care and neglected and delinquent weights
[SRC:legislature/bills/2021R1_SB444_introduced.pdf p.2] [SRC:legislature/bills/2021R1_SB444_overview.html].

Our estimate runs SB 401 through the department's 2026-27 estimate with the same total, student counts and local
revenue:

- As a rough guide, districts where more than about 11.0% of resident students are counted in poverty would gain
  [DER:el_and_poverty_weights/sb401_break_even_share]; a district's other weights and adjustments move its break-even. Each student
  counted in poverty would bring about $5,694 more [DER:el_and_poverty_weights/sb401_poverty_extra_per_student], while the amount per
  weighted student would fall from $11,638 [DER:el_and_poverty_weights/per_weighted_student] to $11,388
  [DER:el_and_poverty_weights/sb401_per_weighted_student].
- The largest gain would be David Douglas School District's, $2.02 million [DER:el_and_poverty_weights/sb401_top_gain_m]; the largest loss would be Beaverton School District's,
  $4.09 million [DER:el_and_poverty_weights/sb401_top_loss_m]. Reynolds School District, where 17.3% of resident students are counted in poverty
  [DER:el_and_poverty_weights/reynolds_poverty_share_admr], would gain $1.56 million [DER:el_and_poverty_weights/sb401_reynolds_gain_m], $121 per weighted
  student [DER:el_and_poverty_weights/sb401_reynolds_gain_per_admw].
- Making up every losing district's loss would cost about $27.0 million in 2026-27 [DER:el_and_poverty_weights/sb401_loss_m]. Funding
  the extra weight without lowering the amount per weighted student would take at most about $170 million more state
  money in 2026-27; the figure includes districts whose local taxes would already cover their increase, so the real
  amount would be lower [DER:el_and_poverty_weights/sb401_added_cost_m].

The [formula calculator](/tools/formula-calculator/) runs other weights the same way
as our estimate.

### Where the 2027 decision stands

As of Dec. 20, 2026, the archive has no 2027 bill on the weights. In July 2026, The Oregonian reported that Rep. Zach
Hudson, D-District 49 (Troutdale, Fairview, Wood Village, Gresham, Portland) [SRC:legislature/members/hudson.html],
who chaired the House Education Committee in 2026
[SRC:legislature/appointments/2026-01-23_house-committee-assignments.pdf p.2], favors a full formula rewrite rather
than fixing the poverty count alone, aiming for legislation in 2027 with changes in effect by 2029-30 [NEWS:NEWS-20260709-oregonian-1]. The
appointments for 2027 that the speaker nominee made on Dec. 18, 2026, effective once the House elects him speaker,
don't name Hudson to the House P-12 Education Committee; they name him to Ways and Means and its Education Subcommittee
[SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.1] [SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.3]
[SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.4].

A Salem-Keizer model reported by The Oregonian would count all students matched to enrollment in benefit programs, a method called direct
certification [NEWS:NEWS-20260709-oregonian-1] [SRC:legislature/olis/2025I1/317452_hed-new-mexico-family-income-index-staff-chart.pdf p.1],
at the current extra amount, with no added money [NEWS:NEWS-20260709-oregonian-1]. The article puts that extra at about $2,800 on a base of
about $11,200 per student [NEWS:NEWS-20260709-oregonian-1]; for 2026-27 our estimate gives $2,909 [DER:el_and_poverty_weights/poverty_extra_per_student]
on $11,638 per weighted student [DER:el_and_poverty_weights/per_weighted_student]. By the article's account, the model
would lower the base by about $400 per student. In the model's estimate, Salem-Keizer,
Medford, Springfield, Reynolds, Gresham and David Douglas would each gain $1.5 million to $2.7 million, and Portland
and Beaverton would lose nearly $5 million and $7 million [NEWS:NEWS-20260709-oregonian-1].

## What the sources say

### The weights in law

- ADMw adds "0.5 for each student in average daily membership eligible for and enrolled in an English language learner
  program" and 0.25 times the sum of students in poverty families (as the department determines under State Board
  rules that use Census Bureau poverty data, district student data and other data), children in foster homes and
  children in facilities for neglected and delinquent children [SRC:legislature/ors/ors327.html].
- The target grant per weighted student is $4,500, raised or lowered by $25 for each year a district's average teacher
  experience is above or below the statewide average [SRC:legislature/ors/ors327.html].
- The total extra weight for any student may not exceed 2.0, not counting the weights for poverty, foster care, neglected and delinquent children and small schools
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
- On the School Finance Indicators Database's measure, Oregon's funding has been regressive by poverty since 2013-14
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

- SB 401 (2025), sponsored by Sen. Fred Girod [SRC:legislature/members/senators-all.html]: "Increases the weight allotted for children in poverty"
  [SRC:legislature/bills/2025R1_SB401_introduced.pdf p.1]; changes "[0.25] 0.5" for students in poverty families and
  keeps 0.25 for foster care and neglected and delinquent children [SRC:legislature/bills/2025R1_SB401_introduced.pdf p.2].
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
  averages and adds about $2,800, a 25% boost, for a student recognized as being from a poor family. It reports a Salem-Keizer model in
  which adding all directly certified students at that extra amount, at the same total, would reduce the base by about $400 per student;
  Salem-Keizer, Medford, Springfield, Reynolds, Gresham and David Douglas would gain $1.5 million to $2.7 million, while
  Portland and Beaverton would lose nearly $5 million and $7 million [NEWS:NEWS-20260709-oregonian-1].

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
