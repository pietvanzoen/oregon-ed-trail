#!/usr/bin/env python3
"""Write analysis/data/vote_explanations.json: the written vote explanations legislators filed on our education bills.

    python3 tools/vote_explanations.py

One row per document, by session, bill and date: bill ("2025R1-SB141"), submitter and date as the Legislature lists
them, and the document's url. The list is at https://www.oregonlegislature.gov/pcive/forms/cc.aspx and isn't in the
Legislature's API. That page loads a session's rows, when opened, from the address in list_url(); this tool reads the
same address (adr/20261230-1958-vote-explanations-from-the-legislatures-page.md).

It reads every session with a file in analysis/data/bills/ each time: a new session can have no explanations yet, so
only the past ones show that the page still answers as before. It exits non-zero, writing nothing, when the page
doesn't answer, a session that had explanations has none, or a row has something it can't place. Runs daily in the watch-sources Action,
after tools/olis_bills.py, which writes the list of bills.
"""

import datetime
import html
import json
import os
import re
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ANALYSIS
from fetch_sources import UA, download
from olis_bills import read_bill_files

OUT = os.path.join(ANALYSIS, "data", "vote_explanations.json")
KIND = "Vote Explanation"  # the list also has potential conflicts of interest
# the site leaves the rows out of its answer to an agent that starts "Mozilla/5.0", so ours goes without it
AGENT = re.sub(r"^Mozilla/5\.0 \(compatible; (.*)\)$", r"\1", UA)
ROW_RE = re.compile(r'<tr class="[^"]*">(.*?)</tr>', re.DOTALL)  # any class: a restyled row stops the run
CELL_RE = re.compile(r'<td class="ms-vb2">(.*?)</td>', re.DOTALL)
LINK_RE = re.compile(r'href="(https://www\.oregonlegislature\.gov/pcive/[^"]+)"')


def list_url(session):
    """Where the page gets a session's explanations. The two ids are the list's and the view's, from its source."""
    query = {
        "List": "{B9570BEF-7B43-4CF6-82D2-79250AA06201}",
        "View": "{3EECF110-3C1E-4985-BC60-8CF90D21E705}",
        "ViewCount": "85",
        "IsXslView": "TRUE",
        "IsGroupRender": "TRUE",
        "GroupString": f";#{session};#{KIND};#",
    }
    encoded = urllib.parse.urlencode(query, quote_via=urllib.parse.quote)
    return f"https://www.oregonlegislature.gov/_layouts/15/inplview.aspx?{encoded}"


def parse_rows(page, session):
    """The explanations in the page's answer for a session."""
    out = []
    for row in ROW_RE.findall(page):
        link = LINK_RE.search(row)
        cells = [html.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in CELL_RE.findall(row)]
        if not link or len(cells) != 6 or cells[3] != KIND or cells[5] != session:
            raise ValueError(f"{session}: a row that isn't a vote explanation of the session: {cells}")
        _, measure, submitter, _, date, _ = cells
        month, day, year = map(int, date.split("/"))
        out.append(
            {
                "bill": f"{session}-{measure}",
                "submitter": submitter,
                "date": datetime.date(year, month, day).isoformat(),
                "url": urllib.parse.quote(html.unescape(link[1]), safe=":/"),
            }
        )
    return out


def build(pages, listed, old):
    """The file's rows. pages: {session: the page's answer}; listed: {session: numbers of the bills we follow}; old: the
    file's rows as they are."""
    found = {session: parse_rows(page, session) for session, page in pages.items()}
    had = {r["bill"].split("-")[0] for r in old}
    if gone := sorted(s for s, rows in found.items() if s in had and not rows):
        raise ValueError(f"no vote explanations for {', '.join(gone)}, which had some: has the page changed?")
    return [
        r
        for session in sorted(found)
        for r in sorted(found[session], key=lambda r: (r["bill"], r["date"], r["submitter"]))
        if r["bill"].removeprefix(f"{session}-") in listed[session]
    ]


def main():
    listed = {f["session"]: {b["bill"] for b in f["bills"]} for f in read_bill_files()}
    old = []
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            old = json.load(f)
    rows = build({s: download(list_url(s), AGENT)[0].decode("utf-8") for s in listed}, listed, old)
    lines = ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows)  # a row per line, so a diff shows what's new
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(f"[\n{lines}\n]\n")
    known = {r["url"] for r in old}
    for r in rows:
        if r["url"] not in known:
            print(f"::notice::New vote explanation: {r['bill']}, {r['submitter']}")
    print(f"{len(rows)} vote explanations on {len({r['bill'] for r in rows})} bills")
    return 0


if __name__ == "__main__":
    sys.exit(main())
