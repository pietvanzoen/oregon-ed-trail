#!/usr/bin/env python3
"""Write the formula calculator's Students Experiencing Poverty (SEP) data (#642) from two archived ODE workbooks:

- analysis/data/sep_counts_2025-26.csv: each formula district's enrollment and SEP count from the 2025-26 Spring
  Student Enrollment file. A count ODE suppressed ("*") is blank, and so is a district the file leaves out.
- analysis/data/sep_comparison_2023-24.csv: ODE's own estimate of each district's change with SEP counts (records
  request ODEPRR-2026-0982), with the inputs it takes to rebuild it. Only the calculator's test reads it. The Summary
  sheet doesn't show extended ADMw or the teacher experience difference: they come from the copy of the linked ODE
  workbook that Excel stores in the file (sheet 3 of xl/externalLinks/externalLink1.xml, columns AM and AI). `sep` is
  as the sheet prints it, 0 where ODE's enrollment file suppresses the count.

Values are copied as stored. No xlsx library: tools/ is standard library only, and an .xlsx is a zip of XML."""

import csv
import io
import os
import re
import xml.etree.ElementTree as ET
import zipfile

from common import ROOT, SOURCES

DISTRICTS = "analysis/data/ssf_districts_2026-27.csv"
SPRING = "ode/enrollment/spring-student-enrollment_2025-26.xlsx"
COMPARISON = "ode/ssf/2026-12-16_sep-vs-saipe-by-district-with-enrollment-and-counts_odeprr-2026-0982.xlsx"
OUT_SEP = "analysis/data/sep_counts_2025-26.csv"
OUT_COMPARISON = "analysis/data/sep_comparison_2023-24.csv"
SEP_COLUMN = "Students Experiencing Poverty"
M = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def sheet(data, name):
    """One sheet of an .xlsx (its bytes) as {row number: {column letters: text}}, blank cells left out."""
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        strings = [
            "".join(t.text or "" for t in si.iter(f"{M}t")) for si in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]
        rid = next(
            s.get(f"{R}id") for s in ET.fromstring(z.read("xl/workbook.xml")).iter(f"{M}sheet") if s.get("name") == name
        )
        target = next(
            r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels")) if r.get("Id") == rid
        )
        root = ET.fromstring(z.read(f"xl/{target}"))
    out = {}
    for c in root.iter(f"{M}c"):
        v = c.find(f"{M}v")
        if v is not None:
            col, row = re.fullmatch(r"([A-Z]+)(\d+)", c.get("r")).groups()
            out.setdefault(int(row), {})[col] = strings[int(v.text)] if c.get("t") == "s" else v.text
    return out


def sep_rows(districts, spring):
    """districts: the formula's districts (id, district); spring: the Spring Student Enrollment file's bytes."""
    rows = sheet(spring, "Districts")
    head = {text.strip(): col for col, text in rows.pop(min(rows)).items()}
    for name in ("District ID", "Total Students", SEP_COLUMN):
        if name not in head:
            raise ValueError(f"{SPRING}: no column {name}")
    by_id = {r[head["District ID"]]: r for r in rows.values()}
    out = []
    for d in districts:
        r = by_id.get(d["id"], {})
        sep = r.get(head[SEP_COLUMN], "*")
        if sep != "*" and not sep.isdigit():
            raise ValueError(f"{SPRING}: {d['district']}'s SEP count is {sep}")
        out.append(
            {
                "id": d["id"],
                "district": d["district"],
                "enrolled": r.get(head["Total Students"], ""),
                "sep": "" if sep == "*" else sep,
                "source": f"[SRC:{SPRING}]",
            }
        )
    return out


def comparison_rows(data):
    """ODE's 2023-24 comparison (the workbook's bytes), one row per district."""
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        link = ET.fromstring(z.read("xl/externalLinks/externalLink1.xml"))
    stored = next(s for s in link.iter(f"{M}sheetData") if s.get("sheetId") == "2")
    inputs = {}
    for row in stored:
        cells = {c.get("r").rstrip("0123456789"): c.findtext(f"{M}v") for c in row}
        inputs[cells["A"]] = cells
    out = []
    for n, r in sorted(sheet(data, "Summary").items()):
        if n < 4 or "A" not in r:  # the note, the headings and the totals
            continue
        if r["A"] not in inputs:
            raise ValueError(f"{COMPARISON}: no stored inputs for {r['A']}")
        x = inputs[r["A"]]
        out.append(
            {
                "id": x["E"],
                "district": r["A"],
                "extended_admw": x["AM"],
                "experience_difference": x["AI"],
                "census_poverty": r["F"],
                "census_poverty_public": r["H"],
                "sep": r["J"],
                "general_purpose_grant": r["I"],
                "sep_change": r["P"],
                "source": f"[SRC:{COMPARISON}]",
            }
        )
    return out


def read(path):
    with open(os.path.join(SOURCES, path), "rb") as f:
        return f.read()


def write(path, rows):
    with open(os.path.join(ROOT, path), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, list(rows[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    print(f"{path}: {len(rows)} districts")


def main():
    with open(os.path.join(ROOT, DISTRICTS), newline="", encoding="utf-8") as f:
        districts = list(csv.DictReader(f))
    write(OUT_SEP, sep_rows(districts, read(SPRING)))
    write(OUT_COMPARISON, comparison_rows(read(COMPARISON)))


if __name__ == "__main__":
    main()
