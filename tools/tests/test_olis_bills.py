import csv
import datetime
import glob
import json
import os
import re
import tempfile
import unittest
import zoneinfo
from unittest import mock

import helpers
import olis_bills
from derive_bill_stages import load_stages
from olis_bills import build, committee_votes, floor_votes, in_window, next_meetings, on_list, passed_deadline, walk

SALEM = zoneinfo.ZoneInfo("America/Los_Angeles")
ROOT = os.path.dirname(helpers.TOOLS)
OLIS = os.path.join(ROOT, "sources", "legislature", "olis", "2025R1")


def archived(name):
    with open(os.path.join(OLIS, f"api_2025r1_{name}.json"), encoding="utf-8") as f:
        return json.load(f)["value"]


COMMITTEES = archived("committees")
STAGES = load_stages()
HISTORY = {}
for _path in sorted(glob.glob(os.path.join(OLIS, "api_2025r1_history_bills_*.json"))):
    for _a in archived(os.path.basename(_path)[len("api_2025r1_") : -len(".json")]):
        HISTORY.setdefault(f"{_a['MeasurePrefix']}{_a['MeasureNumber']}", []).append(_a)


KEY = {"MeasurePrefix": "HB", "MeasureNumber": 7}
MEASURE = KEY | {"CatchLine": " School  bill. ", "ChapterNumber": None, "LCNumber": 779}
MEASURES = [
    MEASURE,
    {"MeasurePrefix": "SB", "MeasureNumber": 8, "CatchLine": "Roads.", "ChapterNumber": None},
    {"MeasurePrefix": "HJR", "MeasureNumber": 9, "CatchLine": "Resolution.", "ChapterNumber": None},
]
OLD_FILES = {"2025R1.json": '{"session": "2025R1", "bills": [{"bill": "HB1"}]}\n'}


def at(bill, day):
    """The archived 2025 bill's walk through the entries dated up to day."""
    return walk([a for a in HISTORY[bill] if a["ActionDate"][:10] <= day], bill[0], STAGES, COMMITTEES)


def entries(*texts, chamber="H"):
    """Made-up history: one entry a day from Jan. 1, 2027; a text may start with "S:" or "H:" to set its chamber."""
    out = []
    for n, t in enumerate(texts, 1):
        ch, t = (t[0], t[2:]) if t[1] == ":" else (chamber, t)
        out.append({"MeasureHistoryId": n, "Chamber": ch, "ActionDate": f"2027-01-{n:02}T08:00:00", "ActionText": t})
    return out


def status(*texts):
    return walk(entries(*texts), "H", STAGES, COMMITTEES)["status"]


class Status(unittest.TestCase):
    """Expected values read by hand from each bill's archived history."""

    def test_each_group_on_a_real_2025_bill(self):
        for bill, day, want in (
            ("HB2953", "2025-02-16", "hearing"),  # referred to Education Jan. 17, first hearing Feb. 17
            ("HB2953", "2025-02-17", "committee-vote"),
            ("HB2953", "2025-02-24", "hearing"),  # reported, and on to Revenue the same day
            ("HB2953", "2025-03-13", "committee-vote"),
            ("HB2670", "2025-03-25", "floor-vote"),
            ("HB2670", "2025-04-01", "hearing"),  # passed the House, now in Senate Education
            ("HB2614", "2025-06-13", "conference"),
            ("HB2614", "2025-06-24", "conference"),  # the conference committee's own work session
            ("HB2614", "2025-06-26", "passed-both"),
            ("SB5516", "2025-06-16", "passed-both"),
            ("SB5516", "2025-06-24", "law"),
            ("SB5516", "2025-08-01", "law"),  # "Effective date" comes last
            ("HB2953", "2025-06-27", "stopped"),  # in committee upon adjournment
            ("HB2670", "2025-06-20", "stopped"),  # tabled after both chambers acted
            ("SB233", "2025-06-11", "stopped"),  # failed on the House floor, never reconsidered
            ("HB2016", "2025-06-12", "passed-both"),  # failed June 11, reconsidered and passed June 12
            ("SB875", "2025-06-24", "stopped"),  # vetoed
            ("SB875", "2025-06-27", "stopped"),  # the Senate overrode, the House tabled it
            ("SB83", "2025-06-23", "floor-vote"),  # withdrawn from House Rules
            ("SB849", "2025-03-07", "floor-vote"),  # "Referral denied by order of the President"
        ):
            with self.subTest(bill=bill, day=day):
                assert at(bill, day)["status"] == want, at(bill, day)

    def test_where_and_steps(self):
        w = at("HB3037", "2025-06-12")  # back from the subcommittee to the full committee
        assert (w["chamber"], w["committee"], w["subcommittee"]) == ("H", "JWM", None), w
        w = at("HB5047", "2025-03-27")
        assert (w["committee"], w["subcommittee"]) == ("JWM", "JWMED"), w
        w = at("HB2670", "2025-04-01")
        assert (w["chamber"], w["committee"]) == ("S", "SED"), w
        assert at("HB2670", "2025-03-31")["committee"] is None  # not yet assigned in the Senate
        assert at("SB141", "2025-08-01")["steps"] == {
            "committee": "2025-04-18",
            "first_chamber": "2025-06-05",
            "second_chamber": "2025-06-16",
            "governor": "2025-06-24",
        }
        # the first passages, not the "Repassed." that follows a conference report
        steps = at("HB2614", "2025-06-26")["steps"]
        assert (steps["first_chamber"], steps["second_chamber"]) == ("2025-04-22", "2025-06-11"), steps
        assert at("SB875", "2025-06-27")["steps"]["governor"] is None  # a veto isn't a step passed

    def test_rare_orders(self):
        referred = "Referred to Education with subsequent referral to Ways and Means."
        report = "Recommendation: Do pass and be referred to Ways and Means by prior reference."
        assert status(referred, report) == "hearing"  # the report alone sends it on
        assert status(referred, report, "Subsequent referral to Ways and Means rescinded by order of the Speaker.") == (
            "floor-vote"
        )
        passed = "Third reading. Carried by Ruiz. Passed."
        assert status("Second reading.", passed) == "hearing"
        assert status("Second reading.", passed, "Vote reconsideration carried.") == "floor-vote"
        report = "House adopted Conference Committee Report."
        both = (passed, "S:" + passed, "S:" + report, report, "Repassed.")
        assert status(*both) == "passed-both"
        assert status(*both, "Vote reconsideration carried.") == "floor-vote"
        assert status(*both, "Vote reconsideration carried.", "Repassed.") == "passed-both"
        # one chamber has adopted the report and votes again: the other still has to, and the first passage keeps its date
        one, again = (passed, "S:" + passed, report, "Repassed."), "Vote reconsideration carried."
        assert status(*one, again) == "floor-vote"
        assert status(*one, again, "Repassed.") == "conference"
        assert status(*one, again, "S:" + report, "S:Repassed.") == "conference"
        assert status(*one, again, "S:" + report, "S:Repassed.", "Repassed.") == "passed-both"
        assert status(*one, again, "Carried by Ruiz. Failed.", again, "Repassed.") == "conference"
        steps = walk(entries(*one, again, "Repassed."), "H", STAGES, COMMITTEES)["steps"]
        assert (steps["first_chamber"], steps["second_chamber"]) == ("2027-01-01", "2027-01-02"), steps
        failed = "Motion to rerefer to Committee on Rules failed by voice vote."
        assert status("Second reading.", failed) == "floor-vote"
        assert status(passed, "S:" + passed, "S:Governor signed.", "Motion to table carried.") == "law"

    def test_second_and_third_reading_in_one_entry_is_a_third_reading(self):
        # HB 2395 (2023) in the Senate
        text = "Rules suspended. Second and third reading."
        assert status("Referred to Education.", text) == status("Referred to Education.", "Third reading.")
        # with a result it must stop the run, not hide the vote
        with self.assertRaises(ValueError):
            status("Referred to Education.", "Second and third reading. Carried by Taylor. Passed.")

    def test_a_meeting_only_scheduled_changes_nothing(self):
        # the first three are in the API's 2026 history, SB 1594's among them; the last follows "Public Hearing and Work Session held."
        for text in (
            "Informational Meeting scheduled.",
            "Public Hearing Scheduled.",
            "Public Hearing scheduled.",
            "Public Hearing and Work Session scheduled.",
        ):
            with self.subTest(text=text):
                assert status("Referred to Education.", text) == "hearing"
                assert status("Referred to Education.", "Public Hearing held.", text) == "committee-vote"

    def test_a_bill_that_ends_at_the_desk_has_left_its_committee(self):
        held = ("Referred to Education.", "Work Session held.")
        for last, committee in (
            ("At President's desk upon adjournment.", None),
            ("In committee upon adjournment.", "HED"),
        ):
            with self.subTest(last=last):
                w = walk(entries(*held, last), "H", STAGES, COMMITTEES)
                assert (w["status"], w["chamber"], w["committee"]) == ("stopped", "H", committee), w

    def test_unknown_wording_fails(self):
        for text in (
            "Something new.",
            "Referred to Imaginary Affairs.",
            "Governor did something new.",
            "Motion to take from table carried.",
        ):
            with self.subTest(text=text), self.assertRaises(ValueError) as e:
                status("Second reading.", text)
            assert text in str(e.exception), e.exception


class Deadline(unittest.TestCase):
    def test_passed_deadline(self):
        # HCR 15 (2025): policy committees consider their own chamber's bills by April 9; Rules, revenue and joint
        # committees are exempt
        def late(bill, day="2025-04-10"):
            return passed_deadline(at(bill, day), bill[0], "2025-04-09", day)

        assert late("HB2037")  # House Education, never heard
        assert late("HB2052")  # House Education, heard but not voted out
        assert not late("HB2037", "2025-04-09")  # the deadline day itself
        assert not late("HB2953")  # Revenue
        assert not late("HB3404")  # Rules
        assert not late("SB141", "2025-04-20")  # Ways and Means
        assert not late("HB2670")  # in its second chamber
        never = walk(entries("First reading. Referred to Speaker's desk."), "H", STAGES, COMMITTEES)
        assert passed_deadline(never, "H", "2027-04-07", "2027-04-08")
        assert not passed_deadline(never, "H", None, "2027-04-08")  # no adopted deadline

    def test_adopted_deadline(self):
        rows = [
            {"id": "first-chamber-deadline-2027", "start": "2027-04-07", "status": "tentative"},
            {"id": "first-chamber-deadline-2029", "start": "2029-04-06", "status": "set by law"},
        ]
        with mock.patch.object(olis_bills, "read_csv", return_value=rows):
            got = [olis_bills.adopted_deadline(s) for s in ("2027R1", "2029R1", "2029S1", "2031R1")]
        assert got == [None, "2029-04-06", None, None], got


class Which(unittest.TestCase):
    def test_bill_lists(self):
        files = {
            olis_bills.LIST: [
                {"session": "2027R1", "bill": "HB1", "list": "include"},
                {"session": "2027R1", "bill": "SB2", "list": "exclude"},
                {"session": "2025R1", "bill": "SB3", "list": "include"},
            ],
            olis_bills.NOTES: [
                {"id": "2027R1-HB2953"},
                {"id": "2025R1-SB141"},
            ],
        }
        with mock.patch.object(olis_bills, "read_csv", files.get):
            assert olis_bills.bill_lists("2027R1") == ({"HB1", "HB2953"}, {"SB2"})

    def test_on_list(self):
        def got(*texts, named=(), excluded=()):
            return on_list("HB1", entries(*texts), set(named), set(excluded))

        assert got("Referred to Education.")
        assert got("Without recommendation as to passage, be referred to Education, and then to Ways and Means.")
        assert got("Assigned to Subcommittee On Education.")
        assert got("Referred to P-12 Education.")  # the House committee's name from 2027
        assert not got("Referred to Higher Education and Workforce Development.")
        assert not got("Referred to Judiciary.")
        assert got("Referred to Judiciary.", named=["HB1"])
        assert not got("Referred to Education.", named=["HB1"], excluded=["HB1"])

    def test_list_file(self):
        with open(olis_bills.LIST, newline="", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        assert len({(r["session"], r["bill"]) for r in rows}) == len(rows), "a bill is listed twice"
        for r in rows:
            assert re.fullmatch(r"\d{4}[RS]\d", r["session"]) and re.fullmatch(r"[HS]B\d+", r["bill"]), r
            assert r["list"] in ("include", "exclude") and r["reason"].strip(), r

    def test_2025_laws_match_chapter_numbers(self):
        chapters = {
            f"{m['MeasurePrefix']}{m['MeasureNumber']}": m["ChapterNumber"]
            for m in archived("measures")
            if m["MeasurePrefix"] in ("HB", "SB")
        }
        by_rule = [b for b in HISTORY if on_list(b, HISTORY[b], set(), set())]
        laws = [b for b in by_rule if at(b, "2026-01-01")["status"] == "law"]
        assert (len(by_rule), len(laws)) == (314, 68), (len(by_rule), len(laws))
        # every bill of the session, listed or not
        wrong = [b for b in HISTORY if (at(b, "2026-01-01")["status"] == "law") != bool(chapters[b])]
        assert not wrong, wrong
        # HB 3984 reached the Senate the last day and the clerks never entered "upon adjournment"
        assert [b for b in HISTORY if at(b, "2026-01-01")["status"] not in ("law", "stopped")] == ["HB3984"]

    def test_2025_committees_match_the_api(self):
        """Where the walk leaves each stopped bill is where the API's own current committee has it."""
        current = {f"{m['MeasurePrefix']}{m['MeasureNumber']}": m["CurrentCommitteeCode"] for m in archived("measures")}
        ends = {b: at(b, "2026-01-01")["committee"] for b in HISTORY}
        wrong = [b for b, code in ends.items() if code and code != current[b]]
        assert wrong == ["HB3029"], wrong  # the API's field is empty; its history has it in Rules


class Rows(unittest.TestCase):
    def test_next_meetings(self):
        def item(n, when, code="HED", kind="Public Hearing"):
            return {
                "MeasurePrefix": "HB",
                "MeasureNumber": n,
                "CommitteCode": code,
                "MeetingDate": when,
                "MeetingType": kind,
            }

        items = [
            item(1, "2027-02-03T08:00:00", kind="Work Session"),
            item(1, "2027-02-02T08:00:00"),
            item(1, "2027-02-01T08:00:00"),  # cancelled
            item(2, "2027-01-30T08:00:00"),  # over
        ]
        meetings = [
            {"CommitteeCode": "HED", "MeetingDate": i["MeetingDate"], "MeetingStatus": "Scheduled"} for i in items
        ]
        meetings[2]["MeetingStatus"] = "Cancelled"
        assert next_meetings(items, meetings, "2027-01-31T18:00") == {
            "HB1": {"date": "2027-02-02T08:00", "committee": "HED", "type": "Public Hearing"}
        }

    def test_committee_votes(self):
        def vote(name, meaning, item=7):
            return {
                "CommitteeAgendaItemId": item,
                "MeasurePrefix": "SB",
                "MeasureNumber": 141,
                "CommitteeCode": "SED",
                "MeetingDate": "2025-04-09T08:00:00",
                "VoteName": name,
                "Meaning": meaning,
            }

        # the API repeats some votes, once per committee report
        rows = [vote("Sen B", "Nay"), vote("Sen A", "Aye"), vote("Sen A", "Aye"), vote("Sen C", "Aye")]
        assert committee_votes(rows) == {
            "SB141": [
                {"committee": "SED", "date": "2025-04-09", "votes": {"Aye": ["Sen A", "Sen C"], "Nay": ["Sen B"]}}
            ]
        }

    def test_floor_votes(self):
        def vote(name, said, action=1, chamber="H", day="2025-04-10", text="Third reading.  Carried by X.  Passed."):
            return KEY | {
                "MeasureHistoryId": action,
                "Chamber": chamber,
                "ActionDate": f"{day}T11:00:00",
                "ActionText": text,
                "VoteName": name,
                "Vote": said,
            }

        # a motion and the vote on the bill the same day are two votes, in the order they were taken
        again = {"day": "2025-06-13", "text": "Repassed."}
        rows = [
            vote("Rep B", "Excused", 9, **again),
            vote("Rep C", "Nay", 2),
            vote("Rep B", "Aye", 2),
            vote("Rep A", "Aye", 2),
            vote("Rep B", "Nay", 1, text="Motion to refer to Ways and Means failed."),
        ]
        passed = {"Aye": ["Rep A", "Rep B"], "Nay": ["Rep C"]}
        motion = "Motion to refer to Ways and Means failed."
        assert floor_votes(rows) == {
            "HB7": [
                {"chamber": "H", "date": "2025-04-10", "text": motion, "votes": {"Nay": ["Rep B"]}},
                {"chamber": "H", "date": "2025-04-10", "text": "Third reading. Carried by X. Passed.", "votes": passed},
                {"chamber": "H", "date": "2025-06-13", "text": "Repassed.", "votes": {"Excused": ["Rep B"]}},
            ]
        }

    def test_in_window(self):
        # the use agreement: full refreshes 5 p.m. to 6 a.m.
        hours = {h: in_window(datetime.datetime(2027, 1, 5, h, 30, tzinfo=SALEM)) for h in (5, 6, 12, 16, 17, 23, 0)}
        assert hours == {5: True, 6: False, 12: False, 16: False, 17: True, 23: True, 0: True}, hours


SESSIONS = [{"SessionName": "2027 Regular Session", "BeginDate": "2027-01-19T00:00:00"}]


class Build(unittest.TestCase):
    """main() on a fake session: the queries are replaced by rows."""

    def fake(self, **over):
        tables = {
            "MeasureHistoryActions": [
                a | KEY for a in entries("First reading. Referred to Speaker's desk.", "Referred to Education.")
            ],
            "Committees": COMMITTEES,
            "LegislativeSessions": SESSIONS,
            "MeasureSponsors": [
                KEY | {"LegislatoreCode": "Rep Ruiz", "CommitteeCode": None, "SponsorLevel": "Chief"},
                KEY | {"LegislatoreCode": None, "CommitteeCode": "HED", "SponsorLevel": "Regular"},
                KEY | {"LegislatoreCode": None, "CommitteeCode": None, "SponsorLevel": "Regular"},
            ],
            "MeasureDocuments": [KEY | {"VersionDescription": "Introduced", "DocumentUrl": "https://o/1"}],
        } | over
        self.queries = []

        def odata(entity, filt, select=None):
            self.queries.append((entity, select))
            return tables.get(entity, [])

        return mock.patch.object(olis_bills, "odata", odata)

    def build(self, old=None, now="2027-01-31T18:00", deadline=None, **over):
        with self.fake(**over), mock.patch.object(olis_bills, "adopted_deadline", return_value=deadline):
            return build("2027R1", MEASURES, old or {}, (set(), set()), now)

    def test_bill(self):
        got = self.build()
        assert {k: v for k, v in got.items() if k != "bills"} == {
            "session": "2027R1",
            "name": "2027 Regular Session",
            "start": "2027-01-19",
            "refreshed": "2027-01-31",
            "first_chamber_deadline": None,
        }
        assert got["bills"] == [
            {
                "bill": "HB7",
                "catch_line": "School bill.",
                "lc": 779,
                "status": "hearing",
                "chamber": "H",
                "committee": "House Committee on Education",
                "subcommittee": None,
                "steps": {"committee": None, "first_chamber": None, "second_chamber": None, "governor": None},
                "last_action": {"date": "2027-01-02", "chamber": "H", "text": "Referred to Education."},
                "next_meeting": None,
                "chapter": None,
                "sponsors": {"chief": ["Rep Ruiz"], "regular": ["House Committee on Education"]},
                "committee_votes": [],
                "floor_votes": [],
                "documents": [{"name": "Introduced", "url": "https://o/1"}],
                "history": [
                    {"date": "2027-01-01", "chamber": "H", "text": "First reading. Referred to Speaker's desk."},
                    {"date": "2027-01-02", "chamber": "H", "text": "Referred to Education."},
                ],
            }
        ], got["bills"]

    def test_past_the_deadline(self):
        got = self.build(deadline="2027-01-30")
        assert (got["first_chamber_deadline"], got["bills"][0]["status"]) == ("2027-01-30", "past-deadline")

    def test_a_session_the_api_does_not_list_fails(self):
        with self.assertRaisesRegex(ValueError, "2027R1"):
            self.build(LegislativeSessions=[])

    def test_no_public_names_are_queried(self):
        self.build()
        entities = {e for e, _ in self.queries}
        assert not entities & {"CommitteePublicTestimonies", "CommitteeMeetingDocuments"}, entities
        # AtTheRequestOf and an agenda item's Comments and ExecutiveAppointee can name members of the public
        for entity, select in self.queries:
            assert select, f"{entity} asks for every field"
            assert not re.search("AtTheRequestOf|Comments|ExecutiveAppointee", select), (entity, select)

    def test_a_bill_that_vanishes_fails(self):
        old = {"bills": [{"bill": "HB7"}, {"bill": "SB8"}]}
        with self.assertRaises(ValueError) as e:
            self.build(old=old)
        assert "SB8" in str(e.exception) and "HB7" not in str(e.exception), e.exception


class Main(unittest.TestCase):
    def test_second_page_of_measures_fails(self):
        with self.assertRaises(ValueError):
            self.run_main([MEASURE], mock.Mock(return_value=[]), more="Measures?$skiptoken=5000")

    def run_main(self, measures, odata, files=OLD_FILES, hour=18, more=None, session=None):
        """Run main() on saved measures, or on session's as downloaded; return (exit code, the status files after:
        {name: text})."""
        with tempfile.TemporaryDirectory() as tmp:
            feeds, saved, out = (os.path.join(tmp, n) for n in ("feeds.csv", "measures.json", "bills"))
            os.mkdir(out)
            url = "https://api/Measures?$filter=SessionKey%20eq%20'2027R1'&$format=json"
            for path, text in (
                (feeds, f"name,kind,url,match\nPress,rss,https://x,\nBills,measures,{url},\n"),
                *((os.path.join(out, name), text) for name, text in files.items()),
                (saved, json.dumps({"value": measures, "odata.nextLink": more})),
            ):
                with open(path, "w", encoding="utf-8") as f:
                    f.write(text)
            now = datetime.datetime(2027, 1, 31, hour, tzinfo=SALEM)
            lists = mock.Mock(return_value=(set(), set()))  # not the live files, which gain 2027 rows
            dates = mock.Mock(return_value=None)
            answer = json.dumps({"value": measures}).encode()
            self.download = mock.Mock(return_value=(answer, "application/json"))
            with mock.patch.multiple(
                olis_bills,
                FEEDS=feeds,
                OUT=out,
                odata=odata,
                download=self.download,
                bill_lists=lists,
                adopted_deadline=dates,
            ):
                code = olis_bills.main(["--session", session] if session else ["--measures", saved], now)
            after = {}
            for name in os.listdir(out):
                with open(os.path.join(out, name), encoding="utf-8") as f:
                    after[name] = f.read()
            return code, after

    def test_no_answer_raises_before_writing(self):
        with (
            mock.patch("builtins.open", side_effect=open) as opened,
            self.assertRaises(OSError),
        ):
            self.run_main([MEASURE], mock.Mock(side_effect=OSError("refused")))
        written = [c.args[0] for c in opened.call_args_list if "w" in c.args[1:2]]
        assert [os.path.basename(p) for p in written if os.path.basename(os.path.dirname(p)) == "bills"] == [
            "2025R1.json"
        ], written  # the fixture's

    def test_nothing_to_write_yet(self):
        never = mock.Mock(side_effect=AssertionError("no query expected"))
        assert self.run_main([], never) == (0, OLD_FILES)  # no bills filed yet
        assert self.run_main([MEASURE], never, hour=12) == (0, OLD_FILES)  # outside the API's window
        unassigned = mock.Mock(return_value=[])
        assert self.run_main([MEASURE], unassigned) == (0, OLD_FILES)  # filed, but none on the list yet

    def test_a_listed_bill_missing_from_this_sessions_file_fails(self):
        files = OLD_FILES | {"2027R1.json": '{"session": "2027R1", "bills": [{"bill": "HB7"}]}\n'}
        with self.assertRaises(ValueError) as e:
            self.run_main([], mock.Mock(return_value=[]), files=files)
        assert "HB7" in str(e.exception) and "HB1" not in str(e.exception), e.exception

    def test_writes_its_own_session_only(self):
        def odata(entity, filt, select=None):
            assert "2027R1" in filt, filt
            return {
                "MeasureHistoryActions": [a | KEY for a in entries("Referred to Education.")],
                "Committees": COMMITTEES,
                "LegislativeSessions": SESSIONS,
            }.get(entity, [])

        code, files = self.run_main([MEASURE], odata)
        assert files.keys() == {"2025R1.json", "2027R1.json"} and files["2025R1.json"] == OLD_FILES["2025R1.json"], (
            files
        )
        text = files["2027R1.json"]
        data = json.loads(text)
        assert (code, data["session"], [b["bill"] for b in data["bills"]]) == (0, "2027R1", ["HB7"]), data
        assert sum(line.startswith('{"bill"') for line in text.split("\n")) == 1, text

    def test_a_sponsor_with_no_seat_fails_before_writing(self):
        def odata(entity, filt, select=None):
            return {
                "MeasureHistoryActions": [a | KEY for a in entries("Referred to Education.")],
                "Committees": COMMITTEES,
                "LegislativeSessions": SESSIONS,
                "MeasureSponsors": [
                    KEY | {"LegislatoreCode": "Rep Nobody", "CommitteeCode": None, "SponsorLevel": "Chief"}
                ],
            }.get(entity, [])

        with self.assertRaisesRegex(ValueError, "no seat in 2027R1 for Rep Nobody"):
            self.run_main([MEASURE], odata)

    def test_bill_labels(self):
        vote = {"votes": {"Aye": ["Sen A"], "Nay": ["Rep B"]}}
        floor = {"votes": {"Excused": ["Rep D"]}}
        sponsors = {"chief": ["Rep C"], "regular": ["House Committee on Education"]}
        history = [
            {"chamber": "H", "text": "Third reading. Carried by McIntire, Nguyen H. Passed."},
            {"chamber": "S", "text": "Third reading. Carried by President Wagner. Passed."},
            {"chamber": "S", "text": "Carried over to 06-20 by unanimous consent."},
            {"chamber": "S", "text": "Motion to lay bill on the table carried by Voice Vote."},
        ]
        bill = {"sponsors": sponsors, "committee_votes": [vote], "floor_votes": [floor], "history": history}
        assert olis_bills.bill_labels([bill]) == {
            "Sen A",
            "Rep B",
            "Rep C",
            "Rep D",
            "Rep McIntire",
            "Rep Nguyen H",
            "Sen President Wagner",
        }

    def run_named(self, *texts, measures=(MEASURE,)):
        """run_main() with --session 2026R1, on a bill with this history, beside the 2025 and 2027 files."""

        def odata(entity, filt, select=None):
            assert "2026R1" in filt and "2027R1" not in filt, filt
            return {
                "MeasureHistoryActions": [a | KEY for a in entries(*texts)],
                "Committees": COMMITTEES,
                "LegislativeSessions": SESSIONS,
            }.get(entity, [])

        files = OLD_FILES | {"2027R1.json": '{"session": "2027R1", "bills": [{"bill": "HB1"}]}\n'}
        code, after = self.run_main(list(measures), odata, files=files, session="2026R1")
        return code, after, files

    def test_a_named_session_leaves_the_feeds_session_alone(self):
        code, after, files = self.run_named("Referred to Education.", "In committee upon adjournment.")
        self.download.assert_called_once_with("https://api/Measures?$filter=SessionKey%20eq%20'2026R1'&$format=json")
        assert code == 0 and json.loads(after.pop("2026R1.json"))["session"] == "2026R1"
        assert after == files, after

    def test_a_named_session_with_an_unfinished_bill_fails(self):
        with self.assertRaises(ValueError) as e:
            self.run_named("Referred to Education.")  # the clerks left out the last entry
        assert "HB7" in str(e.exception), e.exception

    def test_a_named_session_with_no_bills_fails(self):
        with self.assertRaises(ValueError) as e:
            self.run_named(measures=())
        assert "2026R1" in str(e.exception), e.exception


if __name__ == "__main__":
    unittest.main()
