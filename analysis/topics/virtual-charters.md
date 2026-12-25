---
title: >
  Online charter schools and State School Fund money
description: >
  State money for online charter school students goes through sponsoring districts, which generally pass on
  at least 80% through grade 8 and 95% in high school.
summary: >
  Online charter schools are public schools run under an agreement with a sponsor, usually a school district. State
  money for their students goes first to that district, which must pass on a minimum share and can keep the rest.
group: How it's shared
parent: formula
---
# Online charters: State School Fund money that follows students

Issue #20. Copied values: `data/virtual_charters_2025-26.csv`, `data/virtual_charters_grades_2025-26.csv` and
`data/virtual_charters_hs_admw_2024-25.csv`. Our calculations: `derived/virtual_charters.csv`, written by
`tools/derive_virtual_charters.py`. The archived copy of the Baker School District 5J's 2025-26 service agreement came
from the district in reply to a public records request (issue #46).

## Analysis

When a student moves to an online charter school that another district sponsors, most of the formula money for that
student moves from the home district to the sponsoring district. The sponsor must pass on most of it to the school and
can keep the rest. The archive has the payment terms for only one school.

### An online charter is a public school, usually sponsored by a school district

A charter school is a public school run under a written agreement with a sponsor [SRC:legislature/ors/ors338.html]
(ORS 338.005), generally a school district [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.33]. An
online charter, which the law calls a virtual public charter school, is one that provides online courses and doesn't
primarily serve students in a physical location [SRC:legislature/ors/ors338.html] (ORS 338.005(5)). Families choose to
enroll, and students from other districts can attend if there's space [SRC:legislature/ors/ors338.html] (ORS 338.125).

A family must notify its own district but doesn't need its approval, unless more than 3% of the students who live
there already attend online charters the district doesn't sponsor. Then the district may say no, and the family can
appeal to the State Board of Education [SRC:legislature/ors/ors338.html] (ORS 338.125). This is known as the 3% rule.

### The state money goes to the sponsoring district, not the one where the student lives

The State School Fund pays districts by student count. An online charter's students count in the district where the
charter is located, and the money for them goes to that district first [SRC:legislature/ors/ors338.html] (ORS
338.155(1)). So when a student leaves a neighborhood school for an online charter sponsored elsewhere, most of the
formula money for that student moves to the sponsoring district.

The amount depends on the district. The General Purpose Grant, the main part of a district's formula money, ran from
$10,801 [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.191] to $11,397
[SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.93] per weighted student in 2025-26 among districts that sponsor
online charters, the Oregon Department of Education estimated in May 2026. A weighted count gives extra weight to
students who cost more to serve [SRC:legislature/ors/ors327.html].

### Outside special education, a sponsor can keep up to 20% through grade 8 and 5% in high school

By law a sponsoring district must pass on at least 80% of its General Purpose Grant per weighted student for
kindergarten through grade 8, and 95% for high school. The same minimums apply to charters that teach in person
[SRC:legislature/ors/ors338.html] (ORS 338.155(2)). For students in special education the minimums are lower, at 40%
and 47.5%, unless the two sides negotiate a different split. The district must identify and evaluate those students
[SRC:legislature/ors/ors338.html] (ORS 338.165).

Each school's contract sets the actual split, and it can be more generous to the school
[SRC:legislature/ors/ors338.html] (ORS 338.155(2), (7)). If every contract paid exactly the general minimums, sponsors
would have kept about $36 million in 2025-26, by our estimate [DER:virtual_charters/sponsor_keep_gradesplit_2025_26].
That uses each school's enrollment by grade. It leaves out the lower special-education minimums, which could let
sponsors keep more.

The archive has payment terms for one school, Baker Web Academy, the largest online charter by student count in
2025-26 [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1]
[SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.2]. The Baker School District 5J's 2025-26
agreement set its pay at the general minimums, 80% and 95%
[SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.1]. By our estimate the district kept
about $5.6 million, or 12.7%, of the grant money for the academy's students that year
[DER:virtual_charters/bwa_keep_under_agreement_2025_26] [DER:virtual_charters/bwa_keep_share_2025_26]. That uses the
school's fall 2025 enrollment by grade.

Under the same agreement the district was to provide special-education services to the academy and a second charter,
Baker Early College, at an estimated cost of $3,435,625. The agreement doesn't say how much
of that is for the academy or which money pays for it, apart from up to $56,100 the academy was to cover for a new position
[SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.1].

### Online charters had about 4% of Oregon's public school students in 2025-26 and about $257 million in formula money, by our estimate

In 2025-26 the 20 online charters in the department's report had about 4.2% of the statewide student count
[DER:virtual_charters/admr_share_2025_26]. About $257 million of state and local formula money was attributable to
their students, by our estimate, before sponsors kept a share [DER:virtual_charters/gpg_attributable_2025_26]. That
multiplies each school's weighted count by its sponsor's grant. The department says it doesn't publish a figure of its
own, because the money flows through the sponsoring districts
[SRC:ode/correspondence/2026-11-24_ode-ssf-coordinator-reply_charter-schools-rate.txt].

Four of the 20 had 51% of the schools' students [DER:virtual_charters/top4_admr_share_2025_26]. The chart's notes name
each school's sponsor.

<!-- site: visual online-charters-2025-26 -->

A sponsor can be smaller than its online charter. Baker Web Academy had a weighted count of 3,915.32 in 2025-26,
against 2,241.97 for the Baker School District 5J without its charters
[SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1].

Other reports give larger numbers. In November 2026 the Oregon Journalism
Project reported about 31,000 students, roughly 6%, in all of the state's online programs, not only charters
[NEWS:NEWS-20261103-wweek-1]. The 2026 Quality Education Model report counts 27,978 students, or 5.2%, in virtual
schools in 2024-25 [SRC:ode/qec/2026_qem_report.pdf p.16] and doesn't say how it defines one.

### A move can also change what other districts get

Moving a student mostly shifts money from one district to another. But every district's share can change if the
statewide weighted count does, because the same money is then divided by more or fewer weighted students. That can
happen in at least three ways:

- A student who was homeschooled or in private school is new to the count.
- A district's weighted count for the formula is the higher of this year's and last year's
  [SRC:legislature/ors/ors327.html] (ORS 327.013(1)) [SRC:ode/qec/2026_qem_report.pdf p.114]. So a student can
  still count at home while the sponsor counts them this year.
- An online charter is assumed to have the same poverty rate as its sponsor [SRC:legislature/ors/ors338.html] (ORS
  338.157). If that is higher than in the students' home districts, the statewide count rises; if it is lower, the
  count falls.

The archived documents don't show how large any of these is.

### The debate is about sponsors' incentives, and most 2025 bills would have widened access or funding

A 2017 audit by the Secretary of State looked at three statewide online charters that contracted with for-profit firms
[SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.36]. It found that the oversight fees, the share
sponsors keep, rise with enrollment, "providing an incentive for districts to allow the schools to grow". It cited
warnings that this may dissuade districts from holding the schools accountable for low performance
[SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.37].

District officials told the auditors the fees also benefit students who don't attend the online schools
[SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.36]
[SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.37]. One sponsor used the money to add district staff,
in part for oversight [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.37].

Some parents say online school works for their families, the Oregon Journalism Project reported
[NEWS:NEWS-20261103-wweek-1].

The audit recommended that the department work with the Legislature to raise standards for sponsors
[SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.40]. A March 2019 follow-up found that hadn't been done
[SRC:fiscal/sos/2019-12_alternative-and-online-education-follow-up.pdf p.8].

In 2025, six bills would have changed online charters' rules or funding. None left committee
[SRC:legislature/bills/2025R1_HB3444_overview.html] [SRC:legislature/bills/2025R1_HB2583_overview.html]
[SRC:legislature/bills/2025R1_HB2144_overview.html] [SRC:legislature/bills/2025R1_SB562_overview.html]
[SRC:legislature/bills/2025R1_SB633_overview.html] [SRC:legislature/bills/2025R1_SB647_overview.html]. Counting
proposed amendments, five would have widened access or funding, and House Bill 2144 would have changed how the 3% rule
is administered [SRC:legislature/bills/2025R1_HB2144_introduced.pdf p.1]. The five:

- Senate Bills 562 and 633 would have removed the 3% rule [SRC:legislature/bills/2025R1_SB562_introduced.pdf p.1]
  [SRC:legislature/bills/2025R1_SB633_introduced.pdf p.1], and Senate Bill 647 would have raised it to 5%
  [SRC:legislature/bills/2025R1_SB647_introduced.pdf p.1].
- Two proposed amendments to House Bill 3444 would have raised the minimum through grade 8 from 80% to 95%, the high
  school rate, and opened Student Investment Account grants, state money for students' mental health and
  academic outcomes [SRC:legislature/ors/ors327.html] (ORS 327.180(2)), to online charters
  [SRC:legislature/olis/2025R1/294106_hb3444-staff-measure-summary.pdf p.1]
  [SRC:legislature/olis/2025R1/294106_hb3444-staff-measure-summary.pdf p.2].
- House Bill 2583 would have opened those grants to online charters that meet existing student demographic tests and
  have no for-profit manager. A proposed amendment dropped the manager limit
  [SRC:legislature/bills/2025R1_HB2583_introduced.pdf p.1]
  [SRC:legislature/olis/2025R1/297340_hb2583-staff-measure-summary.pdf p.1]. They can't apply now
  [SRC:ode/charter/2027-29_sia-virtual-charter-list.pdf p.1].

In a statement published Nov. 3, 2026, Gov. Tina Kotek said she "is actively reviewing the state's current approach to
virtual education" [NEWS:NEWS-20261103-wweek-1]. As of Dec. 1, 2026, the archive has no proposal from Kotek on online
charters. Her recommended 2027-29 budget, released that day [SRC:gov/press/2026-12-01_unveils-2027-29-budget.html],
names no online charter item in its education section or summary book [SRC:gov/budget/2027-29_gb_education.pdf]
[SRC:gov/budget/2027-29_grb_building_oregons_future_together.pdf].

### Still to find

- What the charters' operators spend the money on, and how their students do.
- What the sponsoring districts keep for Fossil Charter School and Oregon Charter Academy. Public records requests or
  follow-ups are open.
- A 2026-27 agreement for Baker, if there is one: the archived one runs through June 30, 2026
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.2].
- A status report on the Secretary of State's audit later than the 2019 follow-up.

## What the sources say

### The law (chapter 338 of the Oregon Revised Statutes)

- A public charter school is an elementary or secondary school operating under a written agreement between a sponsor and
  an applicant; the sponsor is the board of the district where the school is located or the State Board of Education
  [SRC:legislature/ors/ors338.html] (ORS 338.005(2), (4)). Charters are "generally sponsored by a school district"
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.33].
- Enrollment in a charter school is voluntary, and students who live outside the district where it is located may enroll
  if space is available, subject to the 3% rule for virtual charters
  [SRC:legislature/ors/ors338.html] (ORS 338.125(1)-(2)).
- A "virtual public charter school" is a public charter school that provides online courses; it does not include a
  charter school that primarily serves students in a physical location [SRC:legislature/ors/ors338.html]
  (ORS 338.005(5)).
- **Students count where the charter is, not where they live.** For State School Fund purposes, charter students
  are treated as residents of the district in which the charter is located, and the State School Fund money for them
  is paid first to that district [SRC:legislature/ors/ors338.html] (ORS 338.155(1)(a)-(b)).
- **Sponsor's minimum pass-through.** A sponsoring district must contract to pay its charter at least 80% of the
  district's General Purpose Grant per weighted student (weighted average daily membership, ADMw: the student count with
  extra weight for students who cost more to serve) for students in K-8 and at least 95% for grades 9-12; the two
  sides may agree on more [SRC:legislature/ors/ors338.html] (ORS 338.155(2), (7)). For charters sponsored by the State
  Board the minimum is 90% (K-8) and 95% (9-12), and the district must send half of the unpaid portion to the Oregon
  Department of Education [SRC:legislature/ors/ors338.html] (ORS 338.155(3), (5)). For students eligible for special
  education, the payment per weighted student attributable to the student must be at least 40% (K-8) or 47.5% (9-12)
  of the grant, unless the district and the charter negotiate an alternative distribution case by case; the district
  in which the charter is located identifies and evaluates those students [SRC:legislature/ors/ors338.html]
  (ORS 338.165(1), (2), (4)).
- **Which count.** The minimums are shares of the district's "General Purpose Grant per ADMw as calculated under ORS
  327.013" [SRC:legislature/ors/ors338.html] (ORS 338.155(2)). ORS 327.013 calculates the General Purpose Grant on
  the district's extended weighted count, its current or prior year's weighted count, whichever is greater
  [SRC:legislature/ors/ors327.html] (ORS 327.013(1), (1)(c)). Neither section says which count the grant is divided
  by to give the per-student figure. The department determines each district's estimated General Purpose Grant per
  weighted student each year and makes it available to all districts [SRC:legislature/ors/ors338.html] (ORS 338.155(4)).
- **Poverty weight is borrowed from the sponsor.** A charter's weighted count assumes the same share of children in
  poverty as the district where it is located [SRC:legislature/ors/ors338.html] (ORS 338.157).
- **Separate calculation for shrinking sponsors.** If a sponsoring district's own enrollment (leaving out the
  virtual charter) fell from the year before, the department calculates the virtual charter's weighted count
  separately from the district's when working out the district's extended weighted count
  [SRC:legislature/ors/ors338.html] (ORS 338.155(1)(c)(C)). The extended count is the higher of the current or prior
  year's weighted enrollment, a hold-harmless for districts whose enrollment is falling
  [SRC:ode/qec/2026_qem_report.pdf p.114]. The department publishes this calculation in a "Virtual
  Charter School Ext ADMw Transparency Report"
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1].
- **The 3% rule.** A student does not need the resident district's approval to enroll in a virtual charter, only to
  give notice of intent and of enrollment. But if more than 3% of a district's resident students already attend
  virtual charters the district does not sponsor, the district may refuse approval; it must then tell the family
  the current percentage, the right to appeal to the State Board, and other online options
  [SRC:legislature/ors/ors338.html] (ORS 338.125(4)-(5)). The department's guidance dates the option to deny to House
  Bill 2301 (2011), with timelines adjusted by House Bill 3204 (2023)
  [SRC:ode/charter/2026-08_virtual-charter-enrollment-guidance.pdf p.3].
- **No Student Investment Account money.** Virtual charters cannot apply for Student Investment Account grants under
  the Student Success Act, and the department removes their weighted counts from their sponsors' allocations; its
  September 2026 list for 2027-29 names the virtual charters and their sponsors
  [SRC:ode/charter/2027-29_sia-virtual-charter-list.pdf p.1]. The grants are to meet students'
  mental or behavioral health needs and increase academic achievement
  [SRC:legislature/ors/ors327.html] (ORS 327.180(2)).
- The history note for ORS 338.155 lists its 1999 enactment and amendments through 2025, the three most recent being
  2021 c.494, 2023 c.571 and 2025 c.386 [SRC:legislature/ors/ors338.html].
- **2021 (Senate Bill 743, chapter 494).** Added the separate weighted-count calculation for a virtual charter when
  the sponsoring district, leaving out the charter, "had a decrease in ADM compared to the previous school year". For
  the 2021-22 and 2022-23 school years only, for a sponsor of a virtual charter "that had a decrease in ADM for the
  current school year compared to the previous school year", it also set the sponsor's weighted count at the greater
  of its current or previous year's count (leaving out the charter) and the charter's at its current weighted count
  plus 10% of the difference between the two years. It applied from 2021-22 distributions
  [SRC:legislature/laws/2021orlaw0494.pdf p.1] [SRC:legislature/laws/2021orlaw0494.pdf p.2].
- **2023 (Senate Bill 278, chapter 571).** Made the trigger "a decrease in ADM or ADMw" (the student count or the weighted count), applying from 2022-23
  distributions [SRC:legislature/laws/2023orlaw0571.pdf p.1].
- **2025 (House Bill 3038, chapter 386).** Added ORS 338.155(1)(d): students of a charter that is an approved
  recovery school are not counted as residents of its district for State School Fund purposes and are funded under
  ORS 336.680. It made the same exception in ORS 338.165, first applying to 2024-25
  [SRC:legislature/laws/2025orlaw0386.pdf p.3] [SRC:legislature/laws/2025orlaw0386.pdf p.4]. The Legislative Policy
  and Research Office's 2025 summary describes the same change
  [SRC:legislature/lpro/2025_education-legislative-summary.pdf p.19].

### Enrollment and money (2025-26)

- The department's 2025-26 transparency report (second-period student count, dated April 27, 2026) lists each
  virtual charter, its sponsoring district, and its student count (ADMr, resident average daily membership) and weighted count (ADMw) for 2024-25 and
  2025-26 [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1]
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.2]. The values are copied into
  `data/virtual_charters_2025-26.csv`.
- Baker Web Academy has a student count of 3,839.73 in 2025-26, Fossil Charter School 3,294.85 and Oregon Charter
  Academy 2,601.34 [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1]
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.2].
- The department's May 2026 estimate puts the statewide student count at 531,425 and the weighted count at 668,444
  for 2025-26 [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.1].
- The 2026 Quality Education Model report counts 52 virtual schools with 27,978 students (5.2%) in 2024-25
  [SRC:ode/qec/2026_qem_report.pdf p.16].
- The transparency report marks "No" for a separate calculation in Prairie City, Paisley, Fossil and Mitchell and
  "Yes" in the other sponsoring districts
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1]
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.2].
- The Fossil School District's charter has a weighted count of 3,347.06 in 2025-26 against 193.00 for the district
  itself; Prairie City's two virtual charters have 1,290.40 and 120.09 against 542.36; the Baker School District's has
  3,915.32 against 2,241.97 [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1]
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.2].
- The department's estimates give each sponsor's General Purpose Grant per extended weighted student: $10,801 for the
  Mitchell School District [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.191] and $11,397 for the Paisley
  School District [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.93] in 2025-26. Each district page also shows
  a "Charter Schools Rate (ORS 338.155)", which the department does not define on the page; for North Bend it is
  $11,514 against a General Purpose Grant per extended weighted student of $11,129
  [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.32].
- Asked by email, the department's State School Fund Coordinator, Jerod Nunn, replied on Nov. 24, 2026, that the
  Charter Schools Rate is the General Purpose Grant divided by the current-year weighted count, which, he wrote, helps the
  rate reflect the charter's current students [SRC:ode/correspondence/2026-11-24_ode-ssf-coordinator-reply_charter-schools-rate.txt].
- In the same reply he wrote: "This rate is not the 80% or 95% minimum referred to in ORS 338.155." The minimums
  apply to the district's General Purpose Grant per weighted student as calculated under ORS 327.013, the figure
  titled "General Purpose Grant per Extended ADMw" on the district estimates. Charter contracts are written at the
  district level; the department has no part in them, and districts are expected to follow the statute when
  contracting [SRC:ode/correspondence/2026-11-24_ode-ssf-coordinator-reply_charter-schools-rate.txt].
- The department does not publish the dollar amount attributable to virtual schools, the reply says, because those
  dollars flow through the school districts, which pay the charter schools. It pointed to the Fiscal Transparency
  Unit's School Level Expenditure Report Dashboard [SRC:ode/correspondence/2026-11-24_ode-ssf-coordinator-reply_charter-schools-rate.txt].
- North Bend's 2025-26 General Purpose Grant is $36,777,648.12, its 2025-26 weighted count 3,194.12 and its extended
  weighted count 3,304.67 [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.32].
- Scio's 2025-26 General Purpose Grant is $27,800,843.40, its 2025-26 weighted count 2,356.76, and its Charter
  Schools Rate $11,796 [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.118].
- The department's 2025-26 total revenue for formula is $8,248,519,310: state revenue for formula of $5,504,883,786
  (the $5,566,106,000 State School Fund appropriation less transfers and deductions) plus local revenue. The school
  district share is $7,877,335,941, from which high-cost disability grants ($55,000,000) and the district share of the
  educator advancement fund ($6,003,307) are taken before distribution
  [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.1].
- The transparency report does not split virtual charter students between K-8 and 9-12
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1]
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.2].

### The department's charter lists and enrollment by grade

- The department's 2025-26 charter school list (updated Jan. 21, 2026) has a sheet of virtual charters giving each
  one's opening date, contract dates, type of management organization, sponsor and grades served
  [SRC:ode/charter/2025-26_public-charter-schools.xlsx]. Values are copied into
  `data/virtual_charters_grades_2025-26.csv`.
- Applegate Valley Virtual Academy (Three Rivers School District) opened Sept. 1, 2025; Jefferson Classical Academy of
  Oregon (Spray School District) and Stellar Pines Virtual Academy (Colton School District) opened Sept. 2, 2025; all
  three contract with a for-profit education management organization
  [SRC:ode/charter/2025-26_public-charter-schools.xlsx]. The department's 2026-27 list adds Lower Columbia Virtual
  Charter Academy (Astoria School District 1C), opened Sept. 1, 2026 [SRC:ode/charter/2026-27_public-charter-schools.xlsx].
- On Oct. 1, 2025, Applegate Valley had 101 students, Jefferson Classical 10 and Stellar Pines two
  [SRC:ode/enrollment/fallmembershipreport_2025-26.xlsx].
- The department's fall membership report gives each school's Oct. 1, 2025, enrollment by grade, a headcount, not
  average daily membership [SRC:ode/enrollment/fallmembershipreport_2025-26.xlsx]. The transparency report gives each
  virtual charter's student count and extended weighted count as totals, with no grade breakdown
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1].
- The department's 2025-27 High School Success allocations, made "with 2024-25 State School Fund Data", print a 9-12
  weighted count for each district and most charter schools [SRC:ode/grants/2025-27_hss-allocations_2025-09-16.pdf p.1].
  Eighteen of the 20 report charters have their own row; Fossil Charter School and Paisley School do not, and only
  their sponsor districts' rows are printed [SRC:ode/grants/2025-27_hss-allocations_2025-09-16.pdf p.3]
  [SRC:ode/grants/2025-27_hss-allocations_2025-09-16.pdf p.7]. Oregon Charter Academy's row shows 1,383.64
  [SRC:ode/grants/2025-27_hss-allocations_2025-09-16.pdf p.8].
- Contracts for the three largest, per the department's list: Baker Web Academy (managed by a nonprofit charter
  management organization) began Oct. 16, 2024, and runs to June 30, 2032; Oregon Charter Academy June 13, 2024, to
  June 30, 2032; Fossil Charter School July 1, 2025, to June 30, 2030 [SRC:ode/charter/2025-26_public-charter-schools.xlsx].

### Sponsors' records

- Baker's 2025-26 General Purpose Grant per extended weighted student and its Charter Schools Rate are both $11,223
  [SRC:ode/ssf/2025-26_ssf-estimates_2026-05-01.pdf p.2].
- The Baker School District 5J's 2024-25 financial report says the district receives revenue on behalf of Baker Web
  Academy and Baker Early College and passes it on to them, accounted for in its General Fund
  [SRC:districts/baker-5j/fy2024-25_annual-financial-report.pdf p.34]. Describing "Baker Charter School (Charter)", it
  refers to "the 10-year sponsorship agreement that is renewed annually"
  [SRC:districts/baker-5j/fy2024-25_annual-financial-report.pdf p.17]. The report gives no amount passed through or
  kept.
- The Baker School District 5J's 2025-26 service agreement is with Baker Charter Schools, the name it uses for Baker
  Web Academy and Baker Early College together
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.1]. Within 10 business days of each State
  School Fund payment the district passes on the charters' portion, based on the latest weighted-count report and the
  Charter Schools Rate (ORS 338.155) on the latest State School Fund estimate, with adjustments reconciled in May of
  the following school year. Baker Web Academy is paid 80% of that rate for its K-8 weighted count and 95% for 9-12; Baker Early
  College 95%. The agreement has invoices for additional service-agreement items paid within 10 business days of receipt
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.1].
- Under the same agreement, which calls its special-education services consistent with ORS 338.165, the district's
  special-education staff were to serve the charters' students, at an estimated cost
  of $3,435,625 in 2025-26 for 24.80 full-time equivalent staff. Baker Web Academy was to cover up to $56,100 of payroll for
  a new special-education position, to offset what it calls the Measure 98 (High School Success) special-education
  pass-through for the position. It says the district reimburses preapproved supplies, curriculum and services, and lists
  other district services: state reporting, technology, printing (at no cost to the charters), mail, internet and
  administrative support [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.1]
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.2].
- The agreement has the district pass Student Investment Account money to Baker Early College. The charters don't ask for the
  account's poverty pass-through, which the agreement says is because virtual schools don't qualify for it
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.1].
- The agreement runs through June 30, 2026, after which a 2026-27 agreement may be negotiated
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.2]. The charters' superintendent,
  Roland Hobson, dated it Oct. 1, 2025, and Baker's superintendent, Casey Hallgarth, Jan. 20, 2026
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.2]
  [SRC:districts/baker-5j/2025-26_service-agreement_baker-charter-schools.pdf p.3].
- S&P Global Ratings' April 7, 2026, rating update on the Santiam Canyon School District 129J says the district
  retains "a percentage based on a multiyear contract" with Oregon Charter Academy and "has received about $1.5
  million for sponsoring the virtual charter school" in recent years
  [SRC:districts/santiam-canyon/audit_santiam-canyon-sd-129j.pdf p.1]. It puts charter school payments at 72% of the
  district's fiscal 2026 budget [SRC:districts/santiam-canyon/audit_santiam-canyon-sd-129j.pdf p.2]. S&P says Santiam
  Canyon's agreement with Oregon Charter Academy was renewed for seven years starting in 2025
  [SRC:districts/santiam-canyon/audit_santiam-canyon-sd-129j.pdf p.1].
- Oregon Charter Academy's financial report for the year ended June 30, 2025 (a scan; read from the page image)
  shows State School Fund revenue of $32,090,872, up from $28,528,569 the year before, out of total revenue of
  $35,057,972 [SRC:districts/santiam-canyon/2025_oregon-charter-academy-financial-report.pdf p.20]. It lists
  among its principal revenue sources "payments of state school support from Santiam Canyon School District"
  [SRC:districts/santiam-canyon/2025_oregon-charter-academy-financial-report.pdf p.35]. It does not give the amount
  Santiam Canyon kept.

### Secretary of State audits

- The Secretary of State's December 2017 audit of alternative and online education (Report 2017-30) says online
  charters receive "a share of per-student payments from the State School Fund" from their sponsors
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.34]. It found that the department counts a
  full-time online student present for the week after two check-ins with a teacher, and that this attendance
  standard is the basis for State School Fund payments
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.35].
- It says the three statewide virtual charters that contracted with for-profit firms were sponsored by relatively
  small districts that received oversight fees of up to $1 million a year, which district officials told the auditors
  also benefit district students not attending the online schools
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.36]
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.37]. The fees rise with the schools' enrollment,
  "providing an incentive for districts to allow the schools to grow", and the audit cites warnings from researchers and
  national charter groups that this may dissuade districts from holding the schools accountable for low performance
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.37].
- It found district monitoring varied and was low for two of the three schools; the district with relatively
  strong oversight had annual outside reviews and used fee revenue to add district staff, in part for oversight
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.37]. The department generally agreed with the
  audit's recommendations [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.3].
- Its recommendations include strengthening "attendance and funding standards for virtual schools" (10) and
  increasing standards for sponsors of statewide and regional virtual charters (15)
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.39]
  [SRC:fiscal/sos/2017-30_alternative-and-online-education.pdf p.40].
- The March 2019 follow-up (Report 2019-12) rated recommendation 10 partially implemented: the department held work
  sessions in early 2018 but none of four proposals satisfied agency and stakeholder concerns
  [SRC:fiscal/sos/2019-12_alternative-and-online-education-follow-up.pdf p.7]. It rated 13 and 15 not
  implemented; the department said higher sponsor standards "would not be politically viable" in the 2019 session
  [SRC:fiscal/sos/2019-12_alternative-and-online-education-follow-up.pdf p.8].

### What the news reported

- The Oregon Journalism Project's investigation (published Nov. 3, 2026, in Willamette Week) says about 31,000
  students, roughly 6% of K-12, are in the state's online programs, that Oregon has 76 virtual schools, and that
  state money follows each student [NEWS:NEWS-20261103-wweek-1].
- Its main example, Nyssa's online program, is set up by the district with a for-profit company; under its
  contract Nyssa kept 40% of the per-student money and the company got 60% [NEWS:NEWS-20261103-wweek-1]. Nyssa
  does not appear in the department's virtual charter report
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.1]
  [SRC:ode/ssf/2025-26_virtual-charter-ext-admw-transparency_2026-04-27.pdf p.2].
- The article says each student who leaves a brick-and-mortar school for a virtual one costs that school more than
  $11,000 [NEWS:NEWS-20261103-wweek-1].
- The article also covers parents who say online school works for their families
  [NEWS:NEWS-20261103-wweek-1].
- Gov. Tina Kotek's statement to the Oregon Journalism Project said she "is actively reviewing the state's current
  approach to virtual education" [NEWS:NEWS-20261103-wweek-1].

### The governor's 2027-29 recommended budget

- Gov. Tina Kotek's 2027-29 recommended budget, released Dec. 1, 2026
  [SRC:gov/press/2026-12-01_unveils-2027-29-budget.html], names no virtual or online charter item in its education
  section or summary book [SRC:gov/budget/2027-29_gb_education.pdf]
  [SRC:gov/budget/2027-29_grb_building_oregons_future_together.pdf].

### Bills (2025 and 2026 sessions)

- The Legislature's bill-tracking site lists each of the six 2025 bills below as still "In House Committee" or "In
  Senate Committee" with no chapter number [SRC:legislature/bills/2025R1_HB3444_overview.html] [SRC:legislature/bills/2025R1_HB2583_overview.html]
  [SRC:legislature/bills/2025R1_HB2144_overview.html] [SRC:legislature/bills/2025R1_SB562_overview.html]
  [SRC:legislature/bills/2025R1_SB633_overview.html] [SRC:legislature/bills/2025R1_SB647_overview.html].

- **House Bill 3444**, sponsored by Rep. Wright (the Legislature's member listing has one, Rep. Boomer Wright, R-District 9 (Coos Bay) [SRC:legislature/members/representatives-all.html] [SRC:legislature/members/wright.html]): As introduced, it would have raised the minimum pass-through to 95% for non-virtual charters only (virtual charters stay at 80% K-8 / 95% 9-12), loosened Student Investment Account eligibility for non-virtual charters only, let sponsors keep unpaid amounts but required them to be spent on charter administration, and entitled charters to local, state and federal moneys and transportation grants on the same basis as district schools, except that virtual charters would get no share of local revenues. The -1 and -2 amendments would have set 95% for all charters, virtual included, and opened Student Investment Account grants to virtual charters. The staff summary lists a House Education Committee meeting on March 12, 2025. [SRC:legislature/bills/2025R1_HB3444_introduced.pdf p.1] [SRC:legislature/olis/2025R1/294106_hb3444-staff-measure-summary.pdf p.1] [SRC:legislature/olis/2025R1/294106_hb3444-staff-measure-summary.pdf p.2] [SRC:legislature/bills/2025R1_HB3444_overview.html]
- **House Bill 2583**, sponsored by Rep. Emily McIntire, R-District 56: It would have made virtual charters without a for-profit operator eligible for Student Investment Account grants; the -1 amendment would have opened the grants to all virtual charters that meet the demographic tests. The staff summary lists House Education Committee meetings on April 2 and April 7, 2025. [SRC:legislature/bills/2025R1_HB2583_introduced.pdf p.1] [SRC:legislature/olis/2025R1/297340_hb2583-staff-measure-summary.pdf p.1] [SRC:legislature/bills/2025R1_HB2583_overview.html] [SRC:legislature/members/mcintire.html]
- **House Bill 2144**, sponsored by Rep. McIntire: It would have changed timelines for the 3% rule and had the department collect virtual charter enrollment data for districts' calculations. [SRC:legislature/bills/2025R1_HB2144_introduced.pdf p.1] [SRC:legislature/bills/2025R1_HB2144_overview.html]
- **Senate Bill 562**, sponsored by Sen. Dick Anderson, R-District 5 (Lincoln City): It would have removed the 3% approval rule. [SRC:legislature/bills/2025R1_SB562_introduced.pdf p.1] [SRC:legislature/bills/2025R1_SB562_overview.html] [SRC:legislature/members/anderson.html]
- **Senate Bill 633**, sponsored by Sen. Daniel Bonham, R-District 26, who resigned from the Senate in 2025: It would have removed the 3% approval rule (same summary as SB 562). [SRC:legislature/bills/2025R1_SB633_introduced.pdf p.1] [SRC:legislature/bills/2025R1_SB633_overview.html] [SRC:legislature/bills/2025R1_SB562_introduced.pdf p.1] [SRC:legislature/press/2025-10-23_senate-republicans-drazan-appointed-sd26.pdf p.1]
- **Senate Bill 647**, sponsored by Bonham, at the request of former Sen. Dennis Linthicum, R-District 28 in 2021-22, whose Senate term ended in January 2025: It would have raised the 3% threshold to 5%. [SRC:legislature/bills/2025R1_SB647_introduced.pdf p.1] [SRC:legislature/bills/2025R1_SB647_overview.html] [SRC:legislature/members/2021-22_house-districts-to-senate-districts.pdf p.1] [SRC:legislature/press/2025-01-13_senate-republicans-new-senators-sworn-in.pdf p.1]

- The Legislature's 2025 education session summary marks HB 3444 and HB 2583 as not enacted
  [SRC:legislature/lpro/2025_education-legislative-summary.pdf p.12]
  [SRC:legislature/lpro/2025_education-legislative-summary.pdf p.1].
- 2026 session: none of the bill summaries on the Legislature's 2026 session bill list mentions charter, virtual or
  online schools [SRC:legislature/bills/2026R1_session-bills-list.html]. The department's summary of enacted 2026
  education legislation, searched across all 11 pages for "charter", "virtual" and "online", mentions no charter or
  virtual school bill
  [SRC:ode/legislation/2026_summary-enacted-education-legislation.pdf p.1] (cover page cited; the claim covers the
  whole document).
- The same page of the Legislative Policy and Research Office summary lists House Bill 3953 as enacted under "K-12:
  Charter Schools": federally recognized Tribes may apply to the State Board to sponsor a charter school
  [SRC:legislature/lpro/2025_education-legislative-summary.pdf p.12].

## Derived figures

Our own sums, shares and estimates; methods, inputs and assumptions are in `derived/virtual_charters.csv`.
Estimates ("est") rest on the assumptions listed there. In the table, ADMr is the student count (average daily
membership) and ADMw the weighted count.

| Figure | Value | Kind | Tag |
|---|---|---|---|
| Virtual charters in the department's 2025-26 report | 20 | derived | [DER:virtual_charters/charter_count_2025_26] |
| Sponsoring districts | 17 | derived | [DER:virtual_charters/sponsor_count_2025_26] |
| Sponsors with a separate ADMw calculation ("Yes") | 13 | derived | [DER:virtual_charters/sponsors_separated_2025_26] |
| Sponsors without one ("No") | 4 | derived | [DER:virtual_charters/sponsors_not_separated_2025_26] |
| Virtual charter ADMr, 2025-26 | 22,110 | derived | [DER:virtual_charters/admr_total_2025_26] |
| Virtual charter ADMr, 2024-25 | 20,413 | derived | [DER:virtual_charters/admr_total_2024_25] |
| Share of virtual charter ADMr in the four largest, 2025-26 | 51.0% | derived | [DER:virtual_charters/top4_admr_share_2025_26] |
| Virtual charter ADMr outside the 10 largest, 2025-26 | 3,577 | derived | [DER:virtual_charters/admr_outside_top10_2025_26] |
| Virtual charter ADMw, 2025-26 | 22,714 | derived | [DER:virtual_charters/admw_total_2025_26] |
| Virtual charter ADMw, 2024-25 | 21,035 | derived | [DER:virtual_charters/admw_total_2024_25] |
| Share of statewide ADMr, 2025-26 | 4.2% | derived | [DER:virtual_charters/admr_share_2025_26] |
| Share of statewide ADMw, 2025-26 | 3.4% | derived | [DER:virtual_charters/admw_share_2025_26] |
| Prairie City's two virtual charters, ADMw 2025-26 | 1,410 | derived | [DER:virtual_charters/prairie_city_virtual_admw_2025_26] |
| Formula revenue attributable to virtual charters, 2025-26 | about $257 million | est | [DER:virtual_charters/gpg_attributable_2025_26] |
| That estimate as a share of the school district share of formula revenue | 3.3% | est | [DER:virtual_charters/gpg_attributable_share_2025_26] |
| What sponsors would keep if contracts paid exactly the minimum, low end (all 9-12) | about $13 million | est | [DER:virtual_charters/sponsor_keep_min_2025_26] |
| Same, high end (all K-8) | about $51 million | est | [DER:virtual_charters/sponsor_keep_max_2025_26] |
| North Bend General Purpose Grant per current-year ADMw | $11,514 | derived | [DER:virtual_charters/north_bend_gpg_per_current_admw] |
| Scio General Purpose Grant per current-year ADMw | $11,796 | derived | [DER:virtual_charters/scio_gpg_per_current_admw] |
| Virtual charters on the department's 2025-26 charter list | 23 | derived | [DER:virtual_charters/virtual_charters_listed_2025_26] |
| Oct. 1, 2025, enrollment of the three listed charters missing from the report | 113 | derived | [DER:virtual_charters/new_charters_fall_2025_students] |
| K-8 enrollment, Oct. 1, 2025 (20 report charters) | 13,385 | derived | [DER:virtual_charters/k8_headcount_fall_2025] |
| Grades 9-12 enrollment, Oct. 1, 2025 (20 report charters) | 8,357 | derived | [DER:virtual_charters/hs_headcount_fall_2025] |
| K-8 share of that enrollment | 61.6% | derived | [DER:virtual_charters/k8_share_fall_2025] |
| What sponsors would keep at the statutory minimum, using each school's grade split | about $36 million | est | [DER:virtual_charters/sponsor_keep_gradesplit_2025_26] |
| What Santiam Canyon would keep from Oregon Charter Academy at the statutory minimum | about $3.9 million | est | [DER:virtual_charters/orca_keep_at_minimum_2025_26] |
| What the Baker School District 5J kept of the General Purpose Grant money for Baker Web Academy's students under its 2025-26 service agreement | about $5.6 million | est | [DER:virtual_charters/bwa_keep_under_agreement_2025_26] |
| The same as a share of that money | 12.7% | est | [DER:virtual_charters/bwa_keep_share_2025_26] |
| What it passed on to Baker Web Academy under that agreement | about $38.3 million | est | [DER:virtual_charters/bwa_passed_through_2025_26] |
| General Purpose Grant attributable to Oregon Charter Academy's students, 2025-26 | about $31.1 million | est | [DER:virtual_charters/orca_formula_revenue_2025_26] |
| Report charters with their own High School Success row | 18 | derived | [DER:virtual_charters/hss_listed_charters] |
| 9-12 share of those charters' 2024-25 ADMw | 48.0% | est | [DER:virtual_charters/hs_admw_share_2024_25] |
| 9-12 share of the same charters' Oct. 1, 2025, headcount | 45.8% | derived | [DER:virtual_charters/hs_headcount_share_hss_charters_fall_2025] |

The $257 million estimate multiplies each virtual charter's extended weighted count in the transparency report by
its sponsor's General Purpose Grant per extended weighted student. It mixes state and local money (the grant is
calculated before local revenue is subtracted), leaves out the transportation grant and high-cost disability grants,
and uses each sponsor's average rate. It is one year of state plus local formula revenue, not State School Fund
appropriation.
