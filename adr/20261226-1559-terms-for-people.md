# Our text describes people in plain, people-first words; a law's wording stays in quotes

Status: accepted (2026-12-26, PR #612)

## Context
A draft page copied "poverty families" from ORS 327.013 into our own sentences. `STYLE.md` had no rule for choosing between
a law's wording, an agency's and plain words, and pages already mixed "special education students" with "students in
special education".

## Decision
`STYLE.md`, "Terms for people": put the person first for any group, quote a law's wording or replace it, name whose count a figure is, and use one term per
group from a short table. Vale suggests the table's term for the fixed phrases (`.github/styles/FOS/PeopleTerms.yml`).

## Options weighed
- **A section and table in `STYLE.md`** (chosen): writers and the clarity reviewer already read it. Costs one more list
  to keep up.
- **A separate terminology guide**: room for more terms, but one more file every session has to know to read.
- **Follow an outside guide in full**: guides disagree (GOV.UK says "disabled people"; Oregon's Legislative Counsel
  drafting manual, 2024 edition, p. 3.22, says "person with a disability"), and none covers Oregon's formula counts.
- **Use the statute's term everywhere**: exact, but it reads as a label for the family. The Oregon Advocacy Commissions
  Office's Inclusive Writing Guide (June 2026) likewise keeps "limited English proficiency" for legal contexts and quotes.
- **"Special education students" for the formula's count**: the usual short form in Oregon Department of Education
  documents. Not adopted: the National Center on Disability and Journalism's guide
  (https://cronkite.asu.edu/ncdj/disability-language-style-guide) advises against "special" to describe a person and
  against "SPED", and allows it for a program's name, so the table names the program: "students in special education".
- **"Students with disabilities" for that count too**: the most common term in the archive's sources, but it names a wider
  group than the students the formula counts.

The same center no longer recommends person-first wording as a default for every person with a disability. These rules
cover groups in our text; a person who states a preference gets the wording they use.

## Revisit when
The law or the department changes a term in the table, or readers report that a term is unclear or unwelcome.
