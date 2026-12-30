---
title: >
  English learner and poverty weights in the formula
description: >
  Oregon's school funding formula pays extra for English learners and students counted in poverty. How the
  weights work, and who would gain or lose from a change.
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
the American Institutes for Research (AIR) found that in 2022-23 state and local spending per student barely changed with a district's poverty rate [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.20].

### English learners and students in poverty count extra

The formula pays each district by its number of students and counts some students as more than one, because they need more
services and their schools may cost more to run [SRC:fiscal/lro/2026-02_basic-facts.pdf p.59]. That extra is called a
weight, and a district's total with the extras is its number of weighted students. State law adds 0.5 for each student in an English language learner program. It adds 0.25 for each student from
a family in poverty, each student in foster care and each child in a state-recognized facility because of neglect or a
juvenile court case ("neglected and delinquent children" in the law) [SRC:legislature/ors/ors327.html]. For the
2026-27 school year, that comes to about $5,819 more [DER:el_and_poverty_weights/el_extra_per_student] for each English learner and $2,909
[DER:el_and_poverty_weights/poverty_extra_per_student] for each student counted in poverty.

The poverty count rests on U.S. Census Bureau data [SRC:legislature/ors/ors327.html], with 100% of the federal poverty level as the income limit
[SRC:legislature/olis/2025I1/317452_hed-new-mexico-family-income-index-staff-chart.pdf p.1].
  See each district's change with that count in the
  [formula calculator, with the poverty count set to SEP](/tools/formula-calculator/?poverty_count=sep). In 2026-27 it counts 11.0% of
resident students [DER:el_and_poverty_weights/poverty_share_admr]. The Oregon Department of Education's own measure for
tracking results is broader. It counts students who get food or cash assistance, are in foster care, lack stable housing
or are migrant, and put about a third, 33.4%, in poverty in 2024-25 [SRC:ode/qec/2026_qem_report.pdf p.20].

### State and local money barely rises with poverty

Higher-poverty districts don't get much more state and local money per student than other districts, and the neediest are
furthest from what the 2025 study says they need. AIR reported three findings that point the same way:

- State and local spending per student barely moved with district Census child poverty in 2022-23 (a correlation of
  0.005) [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.20], and AIR concluded that the distribution "is not
  progressive enough with regards to student needs" [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.47].
- AIR sorted districts into five groups by economic need. In 2022-23, the group with the least need would have needed
  $2,702 more per student from state and local sources, on average, to reach AIR's target. The group with the most need
  would have needed $7,992 more [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42]. The target is student results
  above Oregon's average, by one standard deviation (a measure of how far results spread out) [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36].
- AIR's 2024 companion report found Oregon's state and local funding regressive by poverty since 2013-14 on one national
  measure, meaning higher-poverty districts got less per student on average [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.34]. The data run through
  2021-22 [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.33].

These findings cover more than the formula: AIR counts all current spending from state and local sources
[SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.42], which by our reading includes money outside the formula that
also follows poverty, such as the Student Investment Account's grants. They don't say whether 0.25 is the right poverty weight. AIR
recommends its own weight for economic need [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36], but it applies to an index that mixes Census poverty, neighborhood income, regional wages and the shares of Hispanic and
Black students [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.13] [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.27],
while the formula counts students, so the two weights can't be compared directly.

The Education Law Center, a school-funding advocacy group, grades states on how their state and local funding varies
with Census poverty. In its 2026 report, on 2024 data, it predicted that an Oregon district with 30% Census poverty
gets 5% less state and local money per student than a district with 5% Census poverty. The report ranked Oregon 37th of
48 and graded it F [SRC:orgs/elc/2026-11_making-the-grade-2026.pdf p.19].

### The English learner weight is close to a study's estimate

The 2025 AIR study also estimated how much more districts with English learners need to spend to reach its target for student
results [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.35] [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.36]. By our comparison, the formula's extra is close to that estimate in a
district with about the statewide share of English learners (10.9% of
resident students in 2026-27 [DER:el_and_poverty_weights/el_share_admr]), and lower in one with many.

Extra money averaged over all of a district's students, for every $100 per student in a district with no English learners:

| Share who are English learners | Formula adds | AIR estimate |
|---|---|---|
| 10% | $5.00 [DER:el_and_poverty_weights/el_formula_uplift_10] | $5.30 [DER:el_and_poverty_weights/el_air_uplift_10] |
| 25% | $12.50 [DER:el_and_poverty_weights/el_formula_uplift_25] | $13.90 [DER:el_and_poverty_weights/el_air_uplift_25] |
| 45% | $22.50 [DER:el_and_poverty_weights/el_formula_uplift_45] | $26.40 [DER:el_and_poverty_weights/el_air_uplift_45] |

### Oregon uses one flat weight for each group

AIR's 2024 50-state summary lists 45 states that add money for economically disadvantaged or at-risk students and 48 for English
learners. For each group, 19 states use a single weight or dollar amount, and Oregon is on both lists
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10] [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.11].
Some states, such as Nebraska and New Jersey, give more per student where poverty is more concentrated
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.10]. Oregon's formula doesn't
[SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.35].

### Doubling the poverty weight would shift money among districts

Raising the poverty weight from 0.25 to 0.5 without adding money would raise 90 districts' grants
[DER:el_and_poverty_weights/sb401_districts_up] by about $28.0 million in all [DER:el_and_poverty_weights/sb401_gain_m], or 0.3% of the formula's money
[DER:el_and_poverty_weights/sb401_gain_share], and lower
103 others' [DER:el_and_poverty_weights/sb401_districts_down] by about $27.0 million [DER:el_and_poverty_weights/sb401_loss_m],
compared with current law. That is our estimate, using the department's 2026-27 total, student counts and local revenue. Gains are
larger mainly because about $1.3 million would come from students the department funds outside its district estimates
[DER:el_and_poverty_weights/sb401_outside_m].

See what each district would gain or lose in the
[formula calculator, with the poverty weight set to 0.5](/tools/formula-calculator/?poverty=0.5).

- **Who gains:** as a rough guide, districts where more than about 11.0% of resident students are counted in poverty
  [DER:el_and_poverty_weights/sb401_break_even_share]. The largest gain would be David Douglas School District's, $2.02 million
  [DER:el_and_poverty_weights/sb401_top_gain_m].
- **Who loses:** mostly districts below that share. The amount per weighted student would fall statewide, more than their poverty weight makes up, from $11,638
  [DER:el_and_poverty_weights/per_weighted_student] to $11,388 [DER:el_and_poverty_weights/sb401_per_weighted_student]. The
  largest loss would be Beaverton School District's, $4.09 million [DER:el_and_poverty_weights/sb401_top_loss_m].
- **What it would cost to avoid losses:** at most about $170 million more state money in 2026-27 to keep the amount per
  weighted student where it is [DER:el_and_poverty_weights/sb401_added_cost_m], or about $27.0 million to make up only the
  losing districts' losses [DER:el_and_poverty_weights/sb401_loss_m].

### Bills to double the poverty weight have died in committee

Four bills in [our sources](/sources/) would have doubled the poverty weight, and none passed. Senate Bill 401 (2025)
[SRC:legislature/bills/2025R1_SB401_introduced.pdf p.2], House Bill 2735 (2023)
[SRC:legislature/bills/2023R1_HB2735_introduced.pdf p.2] and House Bill 2501 (2021)
[SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.2] would have left the weights for foster care and for children in
state-recognized facilities at 0.25. Senate Bill 444 (2021) would have doubled those two as well
[SRC:legislature/bills/2021R1_SB444_introduced.pdf p.2]. All four were still in committee when their sessions adjourned
[SRC:legislature/bills/2025R1_SB401_history.json] [SRC:legislature/bills/2023R1_HB2735_history.json]
[SRC:legislature/bills/2021R1_HB2501_history.json] [SRC:legislature/bills/2021R1_SB444_history.json].

By our reading, the debate is over new money and how much of the formula to change. HB 2735 would have added state money
in 2023-25 so that, as far as practicable, no district got less because of the change, but it left the amount blank
[SRC:legislature/bills/2023R1_HB2735_introduced.pdf p.6]. In July 2026 The Oregonian reported that Rep. Zach Hudson,
D-District 49 (Troutdale, Fairview, Wood Village, Gresham, Portland) [SRC:legislature/members/hudson.html], favors a full rewrite
over fixing the poverty count alone and aims for legislation in 2027 [NEWS:NEWS-20260709-oregonian-1]. The Coalition of Oregon School Administrators said similar past bills
stalled without new money to soften losses for low-poverty districts [NEWS:NEWS-20260709-oregonian-1].

Another idea is to count more students at the current weight. In December 2025 Salem-Keizer Public Schools told the
Governor's Racial Justice Council that the Census-based count misses many students in poverty [SRC:gov/racial-justice-council/2025-12-10_education-committee-minutes-and-materials.pdf p.8]. The
district modeled 2023-24 funding with students matched to benefit programs added to the count. With no added money, 96
districts would have lost and 77 gained. The district said it doesn't support that change and isn't advocating for a version
with added state money. It asked for more research, then a redesign
[SRC:gov/racial-justice-council/2025-12-10_education-committee-minutes-and-materials.pdf p.10].

The weights are in state law [SRC:legislature/ors/ors327.html], so changing them takes a bill. The poverty count
follows State Board of Education rules, which by law draw on Census data, district student data and other data the board chooses [SRC:legislature/ors/ors327.html]. The 2027 session begins Jan. 19, 2027 [SRC:legislature/ors/ors171.html].

### Still to find

- Bills on the weights filed for the 2027 session, once they are posted in January. The [2027 bills page](/bills/2027/)
  lists the drafts posted so far, and will list education bills as they come in.
- How the formula's poverty count compares with a count from benefit programs in every district. A department slide gives
  that count for ten large districts [SRC:gov/racial-justice-council/2025-12-10_education-committee-minutes-and-materials.pdf p.32].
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
  See each district's change with that count in the
  [formula calculator, with the poverty count set to SEP](/tools/formula-calculator/?poverty_count=sep).
- The department's 2024-25 breakdown of the weighted count shows the weight each group adds, not the number of students:
  English learners 30,167 (4.55% of the total), poverty 15,946 (2.41%), foster 588 (0.09%) [SRC:gov/racial-justice-council/2026-04-27_education-committee-minutes-and-materials.pdf p.29].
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
- Correlation of state and local spending per pupil with district Census child poverty: 0.005; with school-level economic
  disadvantage: 0.114. AIR says its correlations, across all its
  measures of need, "generally indicate that
  expenditures are associated with higher concentrations of district need", but none is above 0.2 or below -0.2, "indicating these relationships are not
  especially strong" [SRC:legislature/lpro/2025-01_air_cost-of-adequacy.pdf p.20]. "In general, the current funding model in Oregon does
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
  concentration [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.22]; English learners got 1.08 times the base amount
  [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.23].
- Its comparison table lists Oregon's economic disadvantage weight as "Weight = 1.5" and English learners as "Weight =
  1.5" [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.28]. AIR's formula review lists 0.25 for students
  in families experiencing poverty and 0.50 for English learners
  [SRC:legislature/olis/2025R1/292380_air-current-formula-review.pdf p.15].
- On the School Finance Indicators Database's measure, Oregon's funding has been regressive by poverty since 2013-14,
  "meaning higher poverty districts on average receive less state and local funding per pupil"
  [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.34]. "Oregon’s school funding system also does not
  account for the concentration of student populations" [SRC:legislature/lpro/2024-10_air_funding-alternatives.pdf p.35].
  State "policymakers will ultimately need to decide whether and how best to incorporate these factors"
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
  [SRC:legislature/bills/2021R1_SB444_history.json] on June 26, 2021, and HB 2735 on June 25, 2023
  [SRC:legislature/bills/2023R1_HB2735_history.json]. SB 401 had a public hearing on March 19 and a work
  session on April 9, 2025 [SRC:legislature/bills/2025R1_SB401_history.json]; HB 2501 had a work session on April 13, 2021
  [SRC:legislature/bills/2021R1_HB2501_history.json].
- Regular sessions in odd-numbered years start on the Tuesday after the Martin Luther King Jr. holiday.
  In 2027 that Tuesday is Jan. 19 [SRC:legislature/ors/ors171.html].
- SB 401 (2025), sponsored by Sen. Fred Girod [SRC:legislature/members/senators-all.html]: "Increases the weight allotted for children in poverty"
  [SRC:legislature/bills/2025R1_SB401_introduced.pdf p.1]; changes "[0.25] 0.5" for students from families in poverty and
  keeps 0.25 for foster care and for children in state-recognized facilities [SRC:legislature/bills/2025R1_SB401_introduced.pdf p.2].
  The Legislature's page lists it in the Senate Committee on Education, where it was at adjournment [SRC:legislature/bills/2025R1_SB401_overview.html].
- The Legislative Fiscal Office's April 9, 2025 statement on SB 401 is "for the purpose of transmitting the measure from
  the Senate Committee on Education to the Joint Committee on Ways and Means"; "A more complete fiscal analysis on the
  measure will be prepared as the measure is considered in the Joint Committee on Ways and Means"
  [SRC:fiscal/lfo/2025-04-09_sb401-fiscal-impact.pdf p.1]. The Legislative Revenue Office's statement says the bill
  "will have impact on State School Fund distributions" [SRC:fiscal/lro/2025-03-21_sb401-revenue-impact.pdf p.1].
- HB 2501 (2021), sponsored by Representatives Neron, Campos and Ruiz and Representatives Hudson, McLain and Wilde,
  "Increases formula weight for students in poverty families" [SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.1],
  changing "[0.25] 0.5" [SRC:legislature/bills/2021R1_HB2501_introduced.pdf p.2].
  The Legislature's page lists it in the House Committee on Rules, where it was at adjournment [SRC:legislature/bills/2021R1_HB2501_overview.html].
- HB 2735 (2023), sponsored by Rep. Neron, "Increases formula weight for students in poverty families"
  [SRC:legislature/bills/2023R1_HB2735_introduced.pdf p.1], changing "[0.25] 0.5" and keeping 0.25 for foster care and for
  children in state-recognized facilities [SRC:legislature/bills/2023R1_HB2735_introduced.pdf p.2]. It would have increased
  the State School Fund by a blank amount so that no district's 2023-25 distribution fell because of the change, "to the
  greatest extent practicable" [SRC:legislature/bills/2023R1_HB2735_introduced.pdf p.6].
- SB 444 (2021), sponsored by Sen. Knopp, "Increases formula weight for students in poverty families, in foster homes
  and in certain state-recognized facilities" [SRC:legislature/bills/2021R1_SB444_introduced.pdf p.1], changing
  "[0.25] 0.5" for all three [SRC:legislature/bills/2021R1_SB444_introduced.pdf p.2].
  The Legislature's page lists it in the Senate Committee on Finance and Revenue, where it was at adjournment [SRC:legislature/bills/2021R1_SB444_overview.html].

### Counting more students in poverty

- Salem-Keizer Public Schools' paper for the Governor's Racial Justice Council (December 2025) says the Census-based
  definition undercounted student poverty by 114,000 students in 2023-24 [SRC:gov/racial-justice-council/2025-12-10_education-committee-minutes-and-materials.pdf p.8]. That is the district's figure.
- Under "What we are NOT proposing", it says adding direct certification data "would more accurately capture district
  poverty rates", but with no more money "district funding would reshuffle": 96 districts would lose and 77 gain on 2023-24
  data. Salem-Keizer "does not support this oversimplified correction, which could do more harm than good across the
  state". The paper estimates that
  paying for the added students would take about $300 million a year, says almost all districts would benefit and none would
  be harmed, and says the district "is not advocating" for that version either [SRC:gov/racial-justice-council/2025-12-10_education-committee-minutes-and-materials.pdf p.10].
- A department official told the council in April 2026 that the law requires Census data, that the way
  the department uses the data "is not defined in statute", and that it can't drop them entirely "without legislative
  action". The minutes also record the official's caution that a higher poverty weight moves money from one district to another and
  "will bring down the accuracy of" funding in some districts [SRC:gov/racial-justice-council/2026-04-27_education-committee-minutes-and-materials.pdf p.2] [SRC:gov/racial-justice-council/2026-04-27_education-committee-minutes-and-materials.pdf p.3].
- The council's minutes record the department saying that about 14 recent attempts to change the formula failed, in part over
  "sustainable funding" [SRC:gov/racial-justice-council/2025-12-10_education-committee-minutes-and-materials.pdf p.3].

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
- The July 2026 article says Oregon spends about $11,200 on a student with no special needs whose teachers' experience matches state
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
| SB 401: total gains as a share of the formula's money (est.) | 0.3% | [DER:el_and_poverty_weights/sb401_gain_share] |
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
