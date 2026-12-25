#!/usr/bin/env python3
"""Write analysis/derived/bill_stages.csv: how the stage patterns in tools/olis_action_stages.csv cover the 2025
session's House and Senate bill history (OLIS MeasureHistoryActions, archived under sources/).

The patterns are our reading of free-text action names, tried in file order; the first match wins. Exits non-zero,
writing nothing, when an action text matches none, so new OLIS wording fails CI."""

import csv
import glob
import json
import os
import re
import sys

from common import ROOT

# shortcut: olis_action_stages.csv's example and source columns aren't checked by check_citations.py; check them
# if a page starts citing the file
STAGES = "tools/olis_action_stages.csv"
HISTORY = "sources/legislature/olis/2025R1/api_2025r1_history_bills_*.json"
OUT = os.path.join(ROOT, "analysis", "derived", "bill_stages.csv")
INPUTS = f"{HISTORY}; {STAGES}"
ORDER = "each entry counts once, under the first pattern in the file that matches it"


def load_stages():
    """(stage, label, pattern) per row of STAGES, in file order."""
    with open(os.path.join(ROOT, STAGES), newline="", encoding="utf-8") as f:
        return [(r["stage"], r["label"], re.compile(r["pattern"])) for r in csv.DictReader(f)]


def stage_of(text, stages):
    """The first stage whose pattern matches an action text, or None."""
    return next((s for s, _, p in stages if p.search(text)), None)


def main():
    stages = load_stages()
    actions = []
    for path in sorted(glob.glob(os.path.join(ROOT, HISTORY))):
        with open(path, encoding="utf-8") as f:
            actions += json.load(f)["value"]
    counts = dict.fromkeys([s for s, _, _ in stages], 0)
    ended = set()
    unmatched = set()
    for a in actions:
        stage = stage_of(a["ActionText"], stages)
        if stage is None:
            unmatched.add(a["ActionText"])
            continue
        counts[stage] += 1
        if stage == "ended":
            ended.add((a["MeasurePrefix"], a["MeasureNumber"]))
    if unmatched:
        sys.exit(f"no pattern in {STAGES} matches: " + "; ".join(sorted(unmatched)))
    bills = {(a["MeasurePrefix"], a["MeasureNumber"]) for a in actions}
    session = "2025 House and Senate bills"

    def row(rid, value, unit, label, method, kind="derived", assumptions=""):
        return (rid, value, unit, kind, label, method, INPUTS, assumptions)

    out = [
        row("actions_2025", len(actions), "entries", f"History entries on {session}", "count of rows"),
        row(
            "action_texts_2025",
            len({a["ActionText"] for a in actions}),
            "texts",
            f"Different action texts on {session}",
            "count of distinct ActionText",
        ),
        row("bills_2025", len(bills), "bills", f"{session} with a history entry", "count of distinct bills"),
        row(
            "bills_ended_2025",
            len(ended),
            "bills",
            f"{session} left in committee or at a desk at adjournment",
            "count of distinct bills with an entry in the ended stage",
            "est",
            ORDER,
        ),
    ]
    labels = {s: label for s, label, _ in stages}
    out += [
        row(
            f"stage_{s.replace('-', '_')}_2025",
            n,
            "entries",
            f"History entries on {session}: {labels[s]}",
            "count of rows matching the stage's pattern",
            "est",
            ORDER,
        )
        for s, n in counts.items()
    ]
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["id", "value", "unit", "kind", "label", "method", "inputs", "assumptions"])
        w.writerows(out)


if __name__ == "__main__":
    main()
