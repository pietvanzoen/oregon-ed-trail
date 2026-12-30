import csv
import json
import os
import tempfile
import unittest
from unittest import mock

import helpers  # noqa: F401  (puts tools/ on the path)
import olis_people
from olis_people import LEFT, build, committee_name


def legislator(session, label, first, last, url, chamber="H", district="1", party="Democrat"):
    return {
        "SessionKey": session,
        "LegislatorCode": label,
        "FirstName": first,
        "LastName": last,
        "Chamber": chamber,
        "Party": party,
        "DistrictNumber": district,
        "WebSiteUrl": url and f"https://www.oregonlegislature.gov{url}",
    }


def committee(session, code, name, kind="Joint Committee On", house="J", parent=None):
    return {
        "SessionKey": session,
        "CommitteeCode": code,
        "CommitteeName": name,
        "CommitteeType": kind,
        "HouseOfAction": house,
        "ParentCommitteeCode": parent,
    }


def member(session, code, label, title="Member"):
    return {"SessionKey": session, "CommitteeCode": code, "LegislatorCode": label, "Title": title}


# made up: Dee moves from the House to the Senate during 2027; two people are "Sen Lin" in different sessions
API = {
    "Legislators": [
        legislator("2027I1", "Sen Dee", "Ann", "Dee", "/Dee", "S", "9"),
        legislator("2027R1", "Sen Dee", "Ann", "Dee", "/Dee", "S", "9"),
        legislator("2026R1", "Rep Dee", "Ann", "Dee", "/dee", "H", "17"),
        legislator("2025R1", "Sen Lin", "Bo", "Lin", "/lin", "S", "2", "Republican"),
        legislator("2027R1", "Sen Lin", "Cy", "Lin", "/Linc", "S", "2", "Independent"),
    ],
    "Committees": [
        committee("2027I1", "HED", "Education (Inactive)", "House Interim Committee On", "H"),
        committee("2027R1", "HED", "Education", "House Committee On", "H"),
        committee("2026R1", "HED", "Schools", "House Committee On", "H"),
        committee("2026R1", "JWMED", "Education", "Joint Subcommittee On", parent="JWM"),
    ],
    "CommitteeMembers": [
        member("2027R1", "JWMED", "Sen Lin", "Co-Chair"),
        member("2025R1", "JWMED", "Sen Lin"),
        member("2025R1", "JTF", "Pat Public", "Chair"),  # a member of the public on a task force
    ],
}


def built(old=None, left=(), used=(), **over):
    return build(API | over, old or {}, list(left), set(used))


def seat(session, label, person, chamber, district, party="D"):
    return {
        "session": session,
        "label": label,
        "person": person,
        "chamber": chamber,
        "district": district,
        "party": party,
    }


class Build(unittest.TestCase):
    def test_people_and_seats(self):
        got = built()
        assert got["people"] == [
            {"id": "dee", "name": "Ann Dee"},
            {"id": "lin", "name": "Bo Lin"},
            {"id": "linc", "name": "Cy Lin"},
        ], got["people"]
        # oldest session first, so a person's last row is their seat now; an interim closes its two years
        assert got["legislative_memberships"] == [
            seat("2025R1", "Sen Lin", "lin", "Senate", "2", "R"),
            seat("2026R1", "Rep Dee", "dee", "House", "17"),
            seat("2027R1", "Sen Dee", "dee", "Senate", "9"),
            seat("2027R1", "Sen Lin", "linc", "Senate", "2", "I"),
            seat("2027I1", "Sen Dee", "dee", "Senate", "9"),
        ], got["legislative_memberships"]

    def test_an_interim_comes_after_the_next_years_sessions(self):
        # it runs until the next odd year's session: Dee was a Representative in 2026R1 and a Senator by its end
        rows = [
            legislator("2025I1", "Sen Dee", "Ann", "Dee", "/dee", "S", "9"),
            legislator("2026S1", "Rep Dee", "Ann", "Dee", "/dee", "H", "17"),
            legislator("2025R1", "Rep Dee", "Ann", "Dee", "/dee", "H", "17"),
            legislator("2026R1", "Rep Dee", "Ann", "Dee", "/dee", "H", "17"),
        ]
        got = built(Legislators=rows, CommitteeMembers=[])["legislative_memberships"]
        assert [m["session"] for m in got] == ["2025R1", "2026R1", "2026S1", "2025I1"], got

    def test_committees_and_their_members(self):
        got = built()
        assert got["committees"] == [
            {"code": "HED", "parent": None, "name": "House Committee on Education", "chamber": "House"},
            {"code": "JWMED", "parent": "JWM", "name": "Joint Subcommittee on Education", "chamber": "Joint"},
        ], got["committees"]
        # the label is a different person in each session, and nobody outside the Legislature is kept
        assert got["committee_memberships"] == [
            {"session": "2025R1", "committee": "JWMED", "person": "lin", "title": "Member"},
            {"session": "2027R1", "committee": "JWMED", "person": "linc", "title": "Co-Chair"},
        ], got["committee_memberships"]
        assert "Public" not in json.dumps(got)

    def test_committee_names(self):
        for kind, name, want in (
            ("House Interim Committee On", "Education", "House Committee on Education"),
            ("Joint Interim Subcommittee on", "Higher Education", "Joint Subcommittee on Higher Education"),
            ("Joint Task Force On", "Addiction On Campus", "Joint Task Force on Addiction On Campus"),
            ("Joint", "Emergency Board", "Joint Emergency Board"),
        ):
            got = committee_name(committee("2027R1", "X", name, kind))
            assert got == want, got

    def test_a_seat_the_api_dropped_stays_while_a_bill_or_committee_uses_its_label(self):
        gone = seat("2027R1", "Rep Dee", "dee", "House", "17")
        old = {"legislative_memberships": [gone]}
        assert gone not in built(old)["legislative_memberships"]  # a label the API renamed
        assert gone in built(old, used=[("2027R1", "Rep Dee")])["legislative_memberships"]
        on_committee = [*API["CommitteeMembers"], member("2027R1", "HED", "Rep Dee")]
        got = built(old, CommitteeMembers=on_committee)
        assert gone in got["legislative_memberships"]
        assert {"session": "2027R1", "committee": "HED", "person": "dee", "title": "Member"} in got[
            "committee_memberships"
        ]

    def test_hand_kept_seats_are_added_and_unknown_labels_stop_the_run(self):
        row = seat("2027R1", "Rep Dee", "dee", "House", "17")
        assert row in built(left=[row])["legislative_memberships"]
        with self.assertRaisesRegex(ValueError, "2027R1 Rep Eve.*olis_left_members"):
            built(CommitteeMembers=[member("2027R1", "HED", "Rep Eve")])
        with self.assertRaisesRegex(ValueError, "eve"):  # a hand-kept seat for someone never listed: no name
            built(left=[row | {"person": "eve"}])

    def test_someone_whose_only_session_was_dropped_stays(self):
        old = {
            "people": [{"id": "new", "name": "Nel New"}],
            "legislative_memberships": [seat("2027R1", "Rep New", "new", "House", "3")],
        }
        for used in ([], [("2027R1", "Rep New")]):
            got = built(old, used=used)
            assert {"id": "new", "name": "Nel New"} in got["people"], got["people"]
            assert old["legislative_memberships"][0] in got["legislative_memberships"]
        # the API gave the label's person another page address: the new id replaces the old one
        renamed = [*API["Legislators"], legislator("2027R1", "Rep New", "Nel", "New", "/newn", district="3")]
        got = {p["id"] for p in built(old, Legislators=renamed)["people"]}
        assert "newn" in got and "new" not in got, got
        renamed[-1] |= {"LegislatorCode": "Rep New N"}  # and another label: the seat a bill uses moves to the new id
        got = built(old, used=[("2027R1", "Rep New")], Legislators=renamed)
        assert [p["id"] for p in got["people"] if p["name"] == "Nel New"] == ["newn"], got["people"]
        assert seat("2027R1", "Rep New", "newn", "House", "3") in got["legislative_memberships"]
        with self.assertRaisesRegex(ValueError, "Nel New is both new and newn.*olis_left_members"):
            built(old, left=old["legislative_memberships"], Legislators=renamed)

    def test_a_person_whose_page_address_is_gone_keeps_their_id(self):
        lost = [legislator("2027R1", "Sen Lin", "Cy", "Lin", "")]
        assert [p["id"] for p in built(Legislators=lost, CommitteeMembers=[])["people"]] == ["lin"]
        old = {"legislative_memberships": [seat("2027R1", "Sen Lin", "linc", "Senate", "2")]}
        assert [p["id"] for p in built(old, Legislators=lost, CommitteeMembers=[])["people"]] == ["linc"]
        spaced = [legislator("2027R1", "Sen Rieke Lee", "Ann", "Rieke Lee", "")]
        assert built(Legislators=spaced, CommitteeMembers=[])["people"][0]["id"] == "riekelee"
        both = [*API["Legislators"], legislator("2028R1", "Sen Lin", "Di", "Lin", "")]
        with self.assertRaisesRegex(ValueError, "Bo Lin.*Di Lin"):  # two people would share the id "lin"
            built(Legislators=both)

    def test_stops_when_something_listed_before_is_gone(self):
        for old in (
            {"committees": [{"code": "ZZ"}]},
            {"committee_memberships": [{"session": "2023R1"}]},
            {"legislative_memberships": [seat("2024S1", "Rep Dee", "dee", "House", "17")]},
        ):
            with self.subTest(old=old), self.assertRaisesRegex(ValueError, "not in the API's answer"):
                built(old)


class Main(unittest.TestCase):
    def test_writes_in_hours_only(self):
        with (
            tempfile.TemporaryDirectory() as d,
            mock.patch.object(olis_people, "OUT", d),
            mock.patch.object(olis_people, "read_csv", return_value=[]),
            mock.patch.object(olis_people, "read_bill_files", return_value=[]),
            mock.patch.object(olis_people, "odata", lambda entity, filt, select: API[entity]),
        ):
            with mock.patch.object(olis_people, "in_window", return_value=False):
                assert olis_people.main() == 0
            assert os.listdir(d) == []
            with mock.patch.object(olis_people, "in_window", return_value=True):
                assert olis_people.main() == 0
                first = {f: read(d, f) for f in sorted(os.listdir(d))}
                assert olis_people.main() == 0
            assert sorted(first) == [
                "committee_memberships.json",
                "committees.json",
                "legislative_memberships.json",
                "people.json",
            ]
            assert first["people.json"].splitlines()[1] == '{"id": "dee", "name": "Ann Dee"},'  # one row a line
            assert {f: read(d, f) for f in first} == first  # nothing new, nothing changed

    def test_no_query_asks_for_contact_details(self):
        asked = ",".join(select for _, select in olis_people.QUERIES.values())
        assert not any(w in asked for w in ("Email", "Phone", "Address")), asked


class RealFiles(unittest.TestCase):
    def test_hand_kept_list(self):
        with open(LEFT, newline="", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        assert all(r["reason"].strip() and r["chamber"] in ("House", "Senate") for r in rows), rows


def read(folder, name):
    with open(os.path.join(folder, name), encoding="utf-8") as f:
        return f.read()


if __name__ == "__main__":
    unittest.main()
