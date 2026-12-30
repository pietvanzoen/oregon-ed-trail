"""Expected values are worked out by hand from the small fake workbooks below, not copied from the script's output."""

import io
import unittest
import zipfile

import helpers  # noqa: F401  puts tools/ on the path
import parse_sep_counts as p

NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
REL = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
RELS = 'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"'


def workbook(sheets, extra=None):
    """A minimal .xlsx: {sheet name: rows of cells}. Text goes in the shared strings, as Excel writes it."""
    strings, buf = [], io.BytesIO()

    def cell(ref, v):
        if v is None:
            return ""
        if isinstance(v, str):
            strings.append(v)
            return f'<c r="{ref}" t="s"><v>{len(strings) - 1}</v></c>'
        return f'<c r="{ref}"><v>{v}</v></c>'

    with zipfile.ZipFile(buf, "w") as z:
        names = "".join(f'<sheet name="{n}" sheetId="{i}" r:id="rId{i}"/>' for i, n in enumerate(sheets, 1))
        z.writestr("xl/workbook.xml", f"<workbook {NS} {REL}><sheets>{names}</sheets></workbook>")
        links = "".join(f'<Relationship Id="rId{i}" Target="worksheets/s{i}.xml"/>' for i in range(1, len(sheets) + 1))
        z.writestr("xl/_rels/workbook.xml.rels", f"<Relationships {RELS}>{links}</Relationships>")
        for i, rows in enumerate(sheets.values(), 1):
            body = "".join(
                f'<row r="{n}">{"".join(cell(f"{chr(65 + c)}{n}", v) for c, v in enumerate(row))}</row>'
                for n, row in enumerate(rows, 1)
            )
            z.writestr(f"xl/worksheets/s{i}.xml", f"<worksheet {NS}><sheetData>{body}</sheetData></worksheet>")
        # one string split in two runs, as Excel does when part of a cell is formatted
        items = "".join(f"<si><r><t>{s[:2]}</t></r><r><t>{s[2:]}</t></r></si>" for s in strings)
        z.writestr("xl/sharedStrings.xml", f"<sst {NS}>{items}</sst>")
        for name, text in (extra or {}).items():
            z.writestr(name, text)
    return buf.getvalue()


SEP = p.SEP_COLUMN
SPRING = workbook(
    {
        "Notes": [["About the file"]],
        "Districts": [
            ["Report Year", "District ID", "District Name", "Total Students", SEP],
            [20252026, 1001, "One SD 1", 200, 80],
            [20252026, 1002, "Two SD 2", 12, "*"],
            [20252026, 9999, "A state program", 50, 40],
        ],
    }
)
DISTRICTS = [
    {"id": "1001", "district": "One SD 1"},
    {"id": "1002", "district": "Two SD 2"},
    {"id": "1003", "district": "Three SD 3"},
]


class SepCounts(unittest.TestCase):
    def test_a_count_a_suppressed_count_and_a_district_not_in_the_file(self):
        rows = p.sep_rows(DISTRICTS, SPRING)
        assert [(r["id"], r["enrolled"], r["sep"]) for r in rows] == [
            ("1001", "200", "80"),
            ("1002", "12", ""),
            ("1003", "", ""),
        ]
        assert rows[0]["source"] == f"[SRC:{p.SPRING}]"

    def test_stops_on_a_count_that_is_neither_a_number_nor_suppressed(self):
        bad = workbook({"Districts": [["District ID", "Total Students", SEP], [1001, 200, "n/a"]]})
        with self.assertRaisesRegex(ValueError, "n/a"):
            p.sep_rows(DISTRICTS[:1], bad)

    def test_stops_when_the_count_column_is_gone(self):
        with self.assertRaisesRegex(ValueError, SEP):
            p.sep_rows(DISTRICTS[:1], workbook({"Districts": [["District ID", "Total Students"], [1001, 200]]}))


def linked(cells):
    body = "".join(f'<cell r="{ref}" t="str"><v>{v}</v></cell>' for ref, v in cells.items())
    return {
        "xl/externalLinks/externalLink1.xml": f"<externalLink {NS}><externalBook><sheetDataSet>"
        f'<sheetData sheetId="1"/><sheetData sheetId="2"><row r="4">{body}</row></sheetData>'
        "</sheetDataSet></externalBook></externalLink>"
    }


# columns A to P as in the department's Summary sheet: C the rate, F and H the Census counts, I the grant, J the SEP
# count, P the change with the total held
ROW = ["One SD 1", 200, 0.4, 80, 150, 30, 0.2, 25.5, 1000000, 80, 1030000, 30000, 2.1, 0.03, 990000, -10000.25]
CELLS = {"A4": "One SD 1", "E4": "1001", "AM4": "250.5", "AI4": "-2.61"}


class Comparison(unittest.TestCase):
    def test_joins_the_sheet_to_the_workbooks_stored_inputs(self):
        (row,) = p.comparison_rows(workbook({"Summary": [["Note"], [None], ["District Name"], ROW]}, linked(CELLS)))
        assert row == {
            "id": "1001",
            "district": "One SD 1",
            "extended_admw": "250.5",
            "experience_difference": "-2.61",
            "census_poverty": "30",
            "census_poverty_public": "25.5",
            "sep": "80",
            "general_purpose_grant": "1000000",
            "sep_change": "-10000.25",
            "source": f"[SRC:{p.COMPARISON}]",
        }

    def test_stops_when_the_two_lists_name_different_districts(self):
        cells = {**CELLS, "A4": "Other SD 9"}
        with self.assertRaisesRegex(ValueError, "One SD 1"):
            p.comparison_rows(workbook({"Summary": [["Note"], [None], ["District Name"], ROW]}, linked(cells)))


if __name__ == "__main__":
    unittest.main()
