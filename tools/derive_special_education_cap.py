#!/usr/bin/env python3
"""Write analysis/derived/special_education_cap.csv: our sums and estimates for topics/special-education-cap.md,
from ODE's Nov. 16, 2026 estimate of 2026-27 State School Fund payments (analysis/data/ssf_districts_2026-27.csv)."""

import csv
import os
import statistics

from common import ROOT

DATA = "data/ssf_districts_2026-27.csv"
OUT = os.path.join(ROOT, "analysis", "derived", "special_education_cap.csv")
CAP12 = 0.12  # the 12% cap in the Governor's budget [SRC:gov/budget/2027-29_gb_education.pdf p.2]
NAMED = {"2180": "portland", "2142": "salem_keizer", "2243": "beaverton"}  # the three largest districts' ids

rows = list(csv.DictReader(open(os.path.join(ROOT, "analysis", DATA), newline="", encoding="utf-8")))


def num(r, col):
    return float(r[col])


def above(r):
    """Counted students past the weight ODE gives under the 11% line."""
    return max(0.0, num(r, "sped_child_count_2026_27") - num(r, "sped_2026_27"))


def covered(r):
    """Students above 11% that the district's waiver weight covers (a larger waiver covers no one else)."""
    return min(above(r), num(r, "sped_above_cap_2026_27"))


def unweighted(r):
    """Counted students that neither the 11% weight nor the waiver weight covers."""
    return above(r) - covered(r)


def at_12(r):
    return min(num(r, "sped_child_count_2026_27"), CAP12 * num(r, "admr_2026_27"))


def total(k):
    return sum(num(r, k) for r in rows)


over = [r for r in rows if above(r) > 0]
count, admr = total("sped_child_count_2026_27"), total("admr_2026_27")
under, waiver = total("sped_2026_27"), total("sped_above_cap_2026_27")
over_cap, left_out = sum(above(r) for r in over), sum(unweighted(r) for r in rows)
waived = sum(covered(r) for r in over)
gpg = total("general_purpose_grant") / total("extended_admw")
on_top = sum(at_12(r) - num(r, "sped_2026_27") for r in rows)
toward = sum(max(0.0, at_12(r) - num(r, "sped_2026_27") - num(r, "sped_above_cap_2026_27")) for r in rows)

SHARED = (
    "the formula shares a fixed sum, so more weight lowers every district's grant per weighted student unless the "
    "Legislature adds money"
)
FIXED = SHARED + "; at the 2026-27 statewide General Purpose Grant per extended ADMw"
HEADCOUNT = "child count is ODE's estimate of the Dec. 1 headcount and the cap base is average membership (ADMr)"
out = [
    ("districts", len(rows), "districts", "derived", "School districts in ODE's 2026-27 estimate", "count of rows", ""),
    (
        "child_count",
        round(count),
        "students",
        "derived",
        "Special education child count, all districts, 2026-27 estimate",
        "sum of sped_child_count_2026_27",
        "",
    ),
    (
        "cap_base_admr",
        round(admr),
        "students (ADMr)",
        "derived",
        "ADMr the cap is figured on",
        "sum of admr_2026_27",
        "",
    ),
    (
        "child_count_share",
        round(100 * count / admr, 1),
        "percent",
        "derived",
        "Child count as a share of ADMr, statewide",
        "child_count / cap_base_admr",
        HEADCOUNT,
    ),
    ("weight_under_cap", round(under), "ADMw", "derived", "Weight under the 11% line", "sum of sped_2026_27", ""),
    (
        "weight_waiver",
        round(waiver),
        "ADMw",
        "derived",
        "Weight above 11% (ODE waivers, 2024-25 basis)",
        "sum of sped_above_cap_2026_27",
        "",
    ),
    (
        "weighted_share",
        round(100 * (under + waiver) / admr, 1),
        "percent",
        "derived",
        "Special education weight as a share of ADMr, statewide",
        "(weight_under_cap + weight_waiver) / cap_base_admr",
        "",
    ),
    (
        "districts_over_cap",
        len(over),
        "districts",
        "derived",
        "Districts whose child count is above 11% of ADMr",
        "count of districts where child count > weight under the 11% line",
        HEADCOUNT,
    ),
    (
        "districts_over_cap_no_waiver",
        sum(num(r, "sped_above_cap_2026_27") == 0 for r in over),
        "districts",
        "derived",
        "Districts above 11% with no waiver weight",
        "districts_over_cap with sped_above_cap_2026_27 = 0",
        "",
    ),
    (
        "districts_with_waiver",
        sum(num(r, "sped_above_cap_2026_27") > 0 for r in rows),
        "districts",
        "derived",
        "Districts with waiver weight",
        "count of sped_above_cap_2026_27 > 0",
        "",
    ),
    (
        "students_above_cap",
        round(over_cap),
        "students",
        "derived",
        "Counted students above each district's 11% line",
        "sum over districts of max(0, child count - weight under the 11% line)",
        HEADCOUNT,
    ),
    (
        "students_unweighted",
        round(left_out),
        "students",
        "derived",
        "Counted students above 11% that the waiver doesn't cover",
        "sum over districts of students above 11% - min(students above 11%, waiver weight)",
        HEADCOUNT + "; a waiver larger than a district's count above 11% covers no other district",
    ),
    (
        "students_waiver_covered",
        round(waived),
        "students",
        "derived",
        "Counted students above 11% that waiver weight covers",
        "sum over districts of min(students above 11%, waiver weight)",
        HEADCOUNT,
    ),
    (
        "students_weighted_under",
        round(under),
        "students",
        "derived",
        "Counted students weighted under each district's 11% line",
        "weight_under_cap: one weight for each counted student up to the line",
        HEADCOUNT,
    ),
    (
        "count_share_weighted_under",
        round(100 * under / count, 1),
        "percent",
        "derived",
        "Share of the child count weighted under the 11% line",
        "students_weighted_under / child_count",
        HEADCOUNT,
    ),
    (
        "count_share_waiver",
        round(100 * waived / count, 1),
        "percent",
        "derived",
        "Share of the child count above 11% that waiver weight covers",
        "students_waiver_covered / child_count",
        HEADCOUNT,
    ),
    (
        "count_share_unweighted",
        round(100 * left_out / count, 1),
        "percent",
        "derived",
        "Share of the child count with no special education weight",
        "students_unweighted / child_count",
        HEADCOUNT,
    ),
    (
        "waiver_coverage_statewide",
        round(100 * waived / over_cap, 1),
        "percent",
        "derived",
        "Students above 11% that waiver weight covers, statewide",
        "students_waiver_covered / students_above_cap",
        HEADCOUNT,
    ),
    (
        "waiver_coverage_median",
        round(100 * statistics.median(covered(r) / above(r) for r in over), 1),
        "percent",
        "derived",
        "Median district's share of its students above 11% that waiver weight covers",
        "median over districts_over_cap of min(students above 11%, waiver weight) / students above 11%",
        HEADCOUNT,
    ),
    (
        "gpg_per_ext_admw",
        round(gpg),
        "USD",
        "derived",
        "General Purpose Grant per extended ADMw, statewide, 2026-27",
        "sum of general_purpose_grant / sum of extended_admw",
        "",
    ),
    (
        "waiver_value_year",
        round(waiver * gpg / 1e6, 1),
        "USD millions",
        "est",
        "Waiver weight's share of the General Purpose Grant, 2026-27",
        "weight_waiver x gpg_per_ext_admw",
        "at the 2026-27 statewide General Purpose Grant per extended ADMw; districts' rates differ",
    ),
    (
        "unweighted_value_year",
        round(left_out * gpg / 1e6, 1),
        "USD millions",
        "est",
        "What the unweighted students' weight would be worth a year",
        "students_unweighted x gpg_per_ext_admw",
        FIXED,
    ),
    (
        "unweighted_value_share",
        round(100 * left_out * gpg / total("general_purpose_grant"), 1),
        "percent",
        "est",
        "Unweighted students' weight as a share of all districts' General Purpose Grants, 2026-27",
        "unweighted_value_year / sum of general_purpose_grant",
        FIXED,
    ),
    (
        "cap12_added_on_top",
        round(on_top),
        "ADMw",
        "est",
        "Added weight at a 12% cap if waivers stay as they are",
        "sum of min(child count, 12% of ADMr) - weight under the 11% line",
        "waiver weight unchanged and added on top; " + HEADCOUNT,
    ),
    (
        "cap12_added_toward",
        round(toward),
        "ADMw",
        "est",
        "Added weight at a 12% cap if waiver weight counts toward it",
        "sum of max(0, min(child count, 12% of ADMr) - weight under 11% - waiver weight)",
        "waiver weight counts toward the 12% line; " + HEADCOUNT,
    ),
    (
        "cap12_on_top_value_biennium",
        round(2 * on_top * gpg / 1e6, 1),
        "USD millions",
        "est",
        "Value of the added weight at 12%, waivers on top, two years",
        "cap12_added_on_top x gpg_per_ext_admw x 2",
        "both years like 2026-27; " + FIXED,
    ),
    (
        "cap12_toward_value_biennium",
        round(2 * toward * gpg / 1e6, 1),
        "USD millions",
        "est",
        "Value of the added weight at 12%, waivers toward the cap, two years",
        "cap12_added_toward x gpg_per_ext_admw x 2",
        "both years like 2026-27; " + FIXED,
    ),
]
for r in rows:
    if r["id"] in NAMED:
        name, rate = NAMED[r["id"]], num(r, "general_purpose_grant") / num(r, "extended_admw")
        out += [
            (
                f"{name}_unweighted",
                round(unweighted(r)),
                "students",
                "derived",
                f"{r['district']}: counted students above 11% the waiver doesn't cover",
                "max(0, child count - weight under 11% - waiver weight)",
                HEADCOUNT,
            ),
            (
                f"{name}_unweighted_value_year",
                round(unweighted(r) * rate / 1e6, 1),
                "USD millions",
                "est",
                f"{r['district']}: what those students' weight would be worth a year",
                "unweighted students x the district's General Purpose Grant per extended ADMw",
                SHARED + "; at the district's 2026-27 General Purpose Grant per extended ADMw",
            ),
        ]

with open(OUT, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["id", "value", "unit", "kind", "label", "method", "inputs", "assumptions"])
    for i, v, unit, kind, label, method, assume in out:
        w.writerow([i, v, unit, kind, label, method, DATA, assume])
