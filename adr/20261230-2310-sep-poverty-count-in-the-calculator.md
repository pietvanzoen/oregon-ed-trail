# The formula calculator counts SEP students from 2025-26, less foster care, and falls back to the Census count

Status: accepted (2026-12-30, #642)

## Context
The formula weights students in poverty from a Census estimate. The Oregon Department of Education also publishes its
own count by district, Students Experiencing Poverty (SEP). The calculator now lets a reader switch between them. SEP is
for another school year, is hidden for some small districts and includes students in foster care, whom the formula
counts on a separate line. The maintainer picked the options below on #642.

## Decision
Use the 2025-26 SEP count for both years the formula compares, take the formula's printed foster care and neglected and
delinquent count off it, and keep the Census count, marked, for a district with no SEP count. The department's own
2023-24 comparison is a test, not an option on the page.

## Options weighed
- **Year: 2025-26 (chosen)**: the newest count and the same year as the formula's 2025-26 figures. It can't be compared
  with the department's 2023-24 table directly. **2023-24** would match that table's year, but it misstates districts
  whose enrollment moved since.
- **No SEP count: keep the formula's Census count (chosen)**: 20 rows mix methods, so they're marked. **The whole Census
  count**, as the department's table does, counts children who don't go to the district's schools. **Zero** would cut
  districts because of a privacy rule.
- **Foster care: take off the formula's line (chosen)**: that line also holds children in neglected and delinquent
  facilities, so it can take off a few too many. **SEP's own foster count** is hidden in nearly every district.
  **Leaving it in**, as the department's table does, counts those students twice.
- **How the code switches: replace the count in the model (chosen)**, so every table, chart and file follows the model
  it's given. A parameter through each function would touch about ten signatures.

## Revisit when
The department publishes a newer SEP file or a new estimate of the formula, prints foster care apart from neglected and
delinquent facilities, or a bill names the count it would use.
