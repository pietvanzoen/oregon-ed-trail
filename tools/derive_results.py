#!/usr/bin/env python3
"""Write analysis/derived/results.csv: how far student results moved between years, for topics/results.md."""

import csv
import os

from common import ROOT

DATA = "data/student_results.csv"
OUT = os.path.join(ROOT, "analysis", "derived", "results.csv")
TESTS = (
    "Assumes the state test files are comparable. Files that define the alternate test's scoring count it as not "
    "proficient through 2023-24; later files don't say so. In 2021-22 to 2023-24 the department's recalculated "
    "all-grades rates were up to 0.4 points higher, so a fall that spans the change is probably slightly understated"
)
NATIONAL = "Average scores are estimates from samples of students; difference of the rounded scores the state prints"
ATTENDANCE = "Same definition in both years: present more than 90% of enrolled days"
GRADUATION = (
    "Same series and method in both years; the state suspended some diploma requirements from the class of 2020 on"
)

# (series, first year, last year, "rise" or "fall", label, assumption). A fall is stored as a positive number.
CHANGES = [
    ("graduation", "2014_15", "2018_19", "rise", "Rise in the four-year graduation rate", "Same series and method"),
    ("graduation", "2014_15", "2024_25", "rise", "Rise in the four-year graduation rate", GRADUATION),
    ("graduation", "2018_19", "2024_25", "rise", "Rise in the four-year graduation rate", GRADUATION),
    ("attendance", "2018_19", "2025_26", "fall", "Fall in regular attendance", ATTENDANCE),
    ("attendance", "2022_23", "2025_26", "rise", "Rise in regular attendance", ATTENDANCE),
    ("grade3_ela", "2018_19", "2025_26", "fall", "Fall in third graders proficient in English language arts", TESTS),
    ("grade3_ela", "2024_25", "2025_26", "rise", "Rise in third graders proficient in English language arts", ""),
    ("grade8_math", "2014_15", "2018_19", "fall", "Fall in eighth graders proficient in math", ""),
    ("grade8_math", "2018_19", "2025_26", "fall", "Fall in eighth graders proficient in math", TESTS),
    ("grade8_math", "2024_25", "2025_26", "rise", "Rise in eighth graders proficient in math", ""),
    ("all_grades_ela", "2018_19", "2025_26", "fall", "Fall in students proficient in English language arts", TESTS),
    ("all_grades_math", "2018_19", "2025_26", "fall", "Fall in students proficient in math", TESTS),
    *(
        (
            f"naep_{test}_{place}",
            "2015",
            "2024",
            "fall",
            f"Fall in {name} average score on the National Assessment of Educational Progress, {label}",
            NATIONAL,
        )
        for test, label in [
            ("grade4_reading", "fourth-grade reading"),
            ("grade8_reading", "eighth-grade reading"),
            ("grade4_math", "fourth-grade math"),
            ("grade8_math", "eighth-grade math"),
        ]
        for place, name in [("or", "Oregon's"), ("us", "the U.S.")]
    ),
]


def change(values, series, first, last, direction):
    """Change between two years; raises if it isn't in the stated direction."""
    moved = values[f"{series}_{last}"] - values[f"{series}_{first}"]
    moved = round(moved if direction == "rise" else -moved, 1)
    if moved <= 0:
        raise ValueError(f"{series} {first} to {last} isn't a {direction}: check the label")
    return moved


def main():
    with open(os.path.join(ROOT, "analysis", DATA), newline="", encoding="utf-8") as f:
        values = {r["id"]: float(r["value"]) for r in csv.DictReader(f)}
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["id", "value", "unit", "kind", "label", "method", "inputs", "assumptions"])
        for series, first, last, direction, label, assumption in CHANGES:
            years = f"{first.replace('_', '-')} to {last.replace('_', '-')}"
            w.writerow(
                [
                    f"{series}_{direction}_{first}_to_{last}",
                    change(values, series, first, last, direction),
                    "points" if series.startswith("naep_") else "percentage points",
                    "est" if assumption == TESTS else "derived",
                    f"{label}, {years}",
                    "last year - first year" if direction == "rise" else "first year - last year",
                    f"{series}_{first}; {series}_{last}",
                    assumption,
                ]
            )


main()
