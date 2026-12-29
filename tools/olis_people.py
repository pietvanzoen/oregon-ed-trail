#!/usr/bin/env python3
"""Write analysis/data/legislature/: every legislator since 2023, their seats, the committees and who sits on them.

    python3 tools/olis_people.py

Four JSON files, one row a line, from the Legislature's OData API (adr/20261229-1724-generated-data-and-notes-by-hand.md):

    people                   id, name. The id is the path of the member's page: oregonlegislature.gov/<id>
    legislative_memberships  session, label, person, chamber, district, party. The label is the name the API's sponsors
                             and votes use ("Rep Smith G"); it can mean another person in another session
    committees               code, parent, name, chamber, as in the latest session, or else interim, that has it
    committee_memberships    session, committee, person, title. Legislators only: task forces also seat members of the
                             public, who are never written

The memberships run from the oldest session to the newest, so a person's last row is their latest seat. The API drops a
member who left during a session from that session's list, though bills and committees still use the label: a seat
already in the file stays while they do, or while it's the person's only one, and tools/olis_left_members.csv, kept by
hand, holds those who left before this tool first ran. It exits non-zero, writing nothing, when the API doesn't answer,
a committee or session listed before is gone, a committee has a legislator with no seat, or two people get one id. It
writes nothing, and exits 0, outside the hours the API's use agreement allows a full refresh. Runs daily in the
watch-sources Action, before tools/olis_bills.py, which reads the labels.
"""

import datetime
import json
import os
import re
import sys
import urllib.parse
import zoneinfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import LEGISLATURE, ROOT
from olis_bills import bill_labels, in_window, is_legislator, read_csv, read_statuses
from olis_calendar import odata

OUT = LEGISLATURE
LEFT = os.path.join(ROOT, "tools", "olis_left_members.csv")
SINCE = "SessionKey ge '2023'"  # the first session in analysis/data/bill_status/
QUERIES = {  # legislators' contact details aren't asked for
    "Legislators": (SINCE, "SessionKey,LegislatorCode,FirstName,LastName,Chamber,Party,DistrictNumber,WebSiteUrl"),
    "Committees": (SINCE, "SessionKey,CommitteeCode,CommitteeName,CommitteeType,HouseOfAction,ParentCommitteeCode"),
    "CommitteeMembers": (SINCE, "SessionKey,CommitteeCode,LegislatorCode,Title"),
}
CHAMBER = {"H": "House", "S": "Senate", "J": "Joint"}
PARTY = {"Democrat": "D", "Republican": "R", "Independent": "I"}
SEAT = ("session", "label", "person", "chamber", "district", "party")
FILES = ("people", "legislative_memberships", "committees", "committee_memberships")


def session_order(session):
    """An interim closes its two years: "2025I1" runs until 2027, past "2026R1", so it has a member's later seat."""
    return (int(session[:4]) - 1) // 2, session[4] == "I", session


def committee_name(row):
    """The name tools/olis_bills.py gives it, without "Interim": "House Committee on Education"."""
    kind = re.sub(" On$", " on", row["CommitteeType"].replace("Interim ", ""))
    return f"{kind} {row['CommitteeName']}"


def person_id(row, seats):
    """The path of the member's page. The API can blank it when a member leaves: then the id the file has, or the last name."""
    path = urllib.parse.urlsplit(row["WebSiteUrl"] or "").path.strip("/").lower()
    last = re.sub(r"[^a-z-]", "", row["LastName"].lower())  # as the pages do: "Rieke Smith" is riekesmith
    return path or seats.get((row["SessionKey"], row["LegislatorCode"])) or last


def build(api, old, left, used):
    """The four files' rows. api: the rows of each query in QUERIES; old: the files as they are, {} if none; left: the
    hand-kept seats; used: the (session, label) pairs on the saved bills."""
    old_seats = {(m["session"], m["label"]): m for m in old.get("legislative_memberships", [])}
    old_ids = {k: m["person"] for k, m in old_seats.items()}
    names, seats = {}, {}
    for r in sorted(api["Legislators"], key=lambda r: session_order(r["SessionKey"])):
        key, person = (r["SessionKey"], r["LegislatorCode"]), person_id(r, old_ids)
        name = f"{r['FirstName']} {r['LastName']}"
        if names.setdefault(person, name) != name:
            raise ValueError(f"two people with the id {person}: {names[person]} and {name}")
        seats[key] = {
            "session": key[0],
            "label": key[1],
            "person": person,
            "chamber": CHAMBER[r["Chamber"]],
            "district": r["DistrictNumber"],
            "party": PARTY[r["Party"]],
        }
    seated = [m for m in api["CommitteeMembers"] if is_legislator(m["LegislatorCode"])]
    used = used | {(m["SessionKey"], m["LegislatorCode"]) for m in seated}
    by_hand = {(r["session"], r["label"]): {k: r[k] for k in SEAT} for r in left}
    people = {p["id"]: p["name"] for p in old.get("people", [])} | names
    ids = {name: i for i, name in names.items()}
    # someone whose only sessions the API dropped is kept too, so their page and our notes on them hold; someone the API
    # now lists under another id moves to it
    kept = {
        k: m if m["person"] in names else m | {"person": ids.get(people.get(m["person"]), m["person"])}
        for k, m in old_seats.items()
        if k in used or m["person"] not in names
    }
    seats = kept | by_hand | seats
    people = {m["person"]: people.get(m["person"]) for m in seats.values()}
    if lost := sorted(i for i, name in people.items() if not name):
        raise ValueError(f"no legislator in the API's answer has the id {', '.join(lost)}")
    for i, name in people.items():
        if ids.get(name, i) != i:
            raise ValueError(f"{name} is both {i} and {ids[name]}: change the id in tools/olis_left_members.csv")
    if unknown := sorted({f"{s} {label}" for s, label in used if (s, label) not in seats}):
        raise ValueError(f"no seat for {', '.join(unknown)}: add a row to tools/olis_left_members.csv")
    committees = {}  # an interim renames some ("... (Inactive)"), so its name is used only if no session has the committee
    for c in sorted(api["Committees"], key=lambda c: (c["SessionKey"][4] != "I", c["SessionKey"])):
        committees[c["CommitteeCode"]] = {
            "code": c["CommitteeCode"],
            "parent": c["ParentCommitteeCode"],
            "name": committee_name(c),
            "chamber": CHAMBER[c["HouseOfAction"]],
        }
    memberships = [
        {
            "session": m["SessionKey"],
            "committee": m["CommitteeCode"],
            "person": seats[m["SessionKey"], m["LegislatorCode"]]["person"],
            "title": m["Title"],
        }
        for m in seated
    ]
    new = {
        "people": [{"id": i, "name": n} for i, n in sorted(people.items())],
        "legislative_memberships": sorted(seats.values(), key=lambda m: (session_order(m["session"]), m["label"])),
        "committees": [c for _, c in sorted(committees.items())],
        "committee_memberships": sorted(
            memberships, key=lambda m: (session_order(m["session"]), m["committee"], m["person"])
        ),
    }
    for name, key, now in (  # the seats' sessions in the answer itself: a kept seat could hide a missing one
        ("legislative_memberships", "session", {r["SessionKey"] for r in api["Legislators"]}),
        ("committees", "code", set(committees)),
        ("committee_memberships", "session", {m["session"] for m in memberships}),
    ):
        if gone := {r[key] for r in old.get(name, [])} - now:
            raise ValueError(f"{name} not in the API's answer: {', '.join(sorted(gone))}")
    return new


def main():
    if not in_window(datetime.datetime.now(zoneinfo.ZoneInfo("America/Los_Angeles"))):
        print("::warning::Legislators not refreshed: outside 5 p.m. to 6 a.m. Pacific, the API's hours for it.")
        return 0
    old = {}
    for name in FILES:
        path = os.path.join(OUT, f"{name}.json")
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                old[name] = json.load(f)
    used = {(s["session"], label) for s in read_statuses() for label in bill_labels(s["bills"])}
    new = build({entity: odata(entity, *query) for entity, query in QUERIES.items()}, old, read_csv(LEFT), used)
    os.makedirs(OUT, exist_ok=True)
    for name, rows in new.items():
        # one row per line, so a day's diff shows what changed
        lines = ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows)
        with open(os.path.join(OUT, f"{name}.json"), "w", encoding="utf-8") as f:
            f.write(f"[\n{lines}\n]\n")
    print(", ".join(f"{len(rows)} {name.replace('_', ' ')}" for name, rows in new.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
