import json
import os
import tempfile
import unittest
from unittest import mock

import helpers  # noqa: F401  (puts tools/ on the path)
import vote_explanations
from vote_explanations import build, list_url, parse_rows

SITE = "https://www.oregonlegislature.gov/pcive"


def row(name, measure, who, date="4/5/2027", session="2027R1", kind="Vote Explanation", shade=""):
    """A row of the Legislature's list, as its page writes one."""
    cells = "".join(f'<td class="ms-vb2">{c}</td>' for c in (measure, who, kind, f"<nobr>{date}</nobr>", session))
    link = f'<a onfocus="OnLink(this)" href="{SITE}/{name}.pdf" onclick="return DispEx(this)">{name}</a>'
    return f'<tr class="{shade}"><td class="ms-vb2">{link}</td>{cells}</tr>'


def page(*rows):
    return f'<table><thead><tr valign="top" class="ms-viewheadertr"></tr></thead>{"".join(rows)}</table>'


class ParseRowsTest(unittest.TestCase):
    def test_reads_each_row_with_an_address_that_works_and_an_iso_date(self):
        html = page(
            row("SB 9-A Dee 4-5-2027", "SB9", "Senator Ann Dee"),
            row(
                "HB 10 O&#39;Lin 12-15-2027",
                "HB10",
                "Representative Bo O&#39;Lin",
                "12/15/2027",
                shade="ms-alternating",
            ),
        )
        self.assertEqual(
            parse_rows(html, "2027R1"),
            [
                {
                    "bill": "2027R1-SB9",
                    "submitter": "Senator Ann Dee",
                    "date": "2027-04-05",
                    "url": f"{SITE}/SB%209-A%20Dee%204-5-2027.pdf",
                },
                {
                    "bill": "2027R1-HB10",
                    "submitter": "Representative Bo O'Lin",
                    "date": "2027-12-15",
                    "url": f"{SITE}/HB%2010%20O%27Lin%2012-15-2027.pdf",
                },
            ],
        )

    def test_a_session_with_none_is_empty(self):
        self.assertEqual(parse_rows(page(), "2027R1"), [])

    def test_a_row_it_cannot_place_stops_the_run(self):
        good = row("SB 9 Dee", "SB9", "Senator Ann Dee")
        for bad in (
            good.replace("Vote Explanation", "Potential Conflict of Interest"),
            good.replace("2027R1", "2025R1"),
            good.replace("4/5/2027", "soon"),
            good.replace('<td class="ms-vb2">SB9</td>', ""),
            good.replace("href=", "data-was="),
            good.replace('class="ms-vb2"', 'class="new"').replace('<tr class=""', '<tr class="new"'),
        ):
            with self.subTest(bad), self.assertRaises(ValueError):
                parse_rows(page(bad), "2027R1")


PAGES = {
    "2025R1": page(row("SB 1 Dee", "SB1", "Senator Ann Dee", "6/2/2025", "2025R1")),
    "2027R1": page(
        row("SB 9 Lin", "SB9", "Senator Bo Lin", "4/6/2027"),
        row("SB 9 Dee", "SB9", "Senator Ann Dee", "4/5/2027"),
        row("EA Dee", "", "Senator Ann Dee"),  # an appointment: no bill
        row("SB 8 Dee", "SB8", "Senator Ann Dee"),  # a bill that isn't on our list
    ),
}
LISTED = {"2025R1": {"SB1"}, "2027R1": {"SB9", "SB10"}}


class BuildTest(unittest.TestCase):
    def test_keeps_our_bills_by_session_and_date(self):
        rows = build(PAGES, LISTED, [])
        self.assertEqual(
            [(r["bill"], r["submitter"]) for r in rows],
            [
                ("2025R1-SB1", "Senator Ann Dee"),
                ("2027R1-SB9", "Senator Ann Dee"),
                ("2027R1-SB9", "Senator Bo Lin"),
            ],
        )

    def test_a_session_may_have_none_unless_it_had_some(self):
        pages = PAGES | {"2027R1": page()}
        self.assertEqual(len(build(pages, LISTED, [{"bill": "2025R1-SB1"}])), 1)
        with self.assertRaisesRegex(ValueError, "2027R1"):
            build(pages, LISTED, [{"bill": "2025R1-SB1"}, {"bill": "2027R1-SB9"}])


class MainTest(unittest.TestCase):
    def test_writes_the_file_and_names_only_the_new_filings(self):
        old = [
            {
                "bill": "2025R1-SB1",
                "submitter": "Senator Ann Dee",
                "date": "2025-06-02",
                "url": f"{SITE}/SB%201%20Dee.pdf",
            }
        ]
        answers = {list_url(s): html.encode() for s, html in PAGES.items()}
        files = [{"session": s, "bills": [{"bill": b} for b in bills]} for s, bills in LISTED.items()]
        with tempfile.TemporaryDirectory() as folder:
            out = os.path.join(folder, "vote_explanations.json")
            with open(out, "w", encoding="utf-8") as f:
                json.dump(old, f)
            with (
                mock.patch.object(vote_explanations, "OUT", out),
                mock.patch.object(vote_explanations, "read_bill_files", return_value=files),
                mock.patch.object(vote_explanations, "download", lambda url, agent: (answers[url], url, "text/html")),
                mock.patch("builtins.print") as said,
            ):
                self.assertEqual(vote_explanations.main(), 0)
            with open(out, encoding="utf-8") as f:
                self.assertEqual([r["bill"] for r in json.load(f)], ["2025R1-SB1", "2027R1-SB9", "2027R1-SB9"])
        lines = [c.args[0] for c in said.call_args_list]
        self.assertEqual(sum("::notice::" in line for line in lines), 2)
        self.assertIn("::notice::New vote explanation: 2027R1-SB9, Senator Bo Lin", lines)


if __name__ == "__main__":
    unittest.main()
