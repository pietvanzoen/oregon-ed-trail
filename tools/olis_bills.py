#!/usr/bin/env python3
"""Write analysis/data/bills/<session>.json: every education bill of the session, where it stands and its votes, from OLIS.

    python3 tools/olis_bills.py [--measures measures.json | --session 2026R1]

The session is the one in watch/feeds.csv's `measures` row, or the past one --session names. --measures is that row's
response, saved by tools/watch_sources.py in the same Action so the list of bills is pulled once; without it, the
session's bills are downloaded.
The rest comes from the Legislature's OData API: the session's name and start date, bill history, committees, sponsors,
committee votes, floor votes, agenda items and document links. No query asks for a field that can name a member of the public.

A bill is listed if its history has a referral to Education or an assignment to Ways and Means' Education subcommittee,
or it is in analysis/bill_notes.csv or an `include` row of tools/olis_bill_list.csv; an `exclude` row there takes it off
(adr/20261224-0819-olis-api-bill-tracking.md). Its status is a walk through its history, one entry at a time, by the
stage patterns in tools/olis_action_stages.csv:

    hearing         waiting for a hearing          passed-both     passed both chambers
    committee-vote  heard, waiting for a vote      law             signed, or has a chapter number
    floor-vote      waiting for a floor vote       stopped         adjourned, tabled, vetoed or voted down
    conference      in conference committee        past-deadline   past the committee deadline

It exits non-zero, writing nothing, when the API doesn't answer, an action has wording it can't place, a bill
listed before is gone, a sponsor, voter or carrier has no seat in analysis/data/legislature/ (tools/olis_people.py), or --session
names one with no bills or with a bill that has no ending. It writes nothing, and
exits 0, outside the hours the API's use agreement allows a full refresh, and until the session has bills on the list.
Other sessions' files are never touched. Runs daily in the watch-sources Action
(adr/20261225-1247-bill-status-refresh-in-watch-sources.md).
"""

import argparse
import csv
import datetime
import json
import os
import re
import sys
import zoneinfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ANALYSIS, LEGISLATURE, ROOT
from derive_bill_stages import load_stages, stage_of
from fetch_sources import download
from olis_calendar import odata

FEEDS = os.path.join(ROOT, "watch", "feeds.csv")
OUT = os.path.join(ANALYSIS, "data", "bills")  # a file per session
LIST = os.path.join(ROOT, "tools", "olis_bill_list.csv")
NOTES = os.path.join(ANALYSIS, "bill_notes.csv")  # ours, by hand; this tool only reads their ids
CALENDAR = os.path.join(ANALYSIS, "data", "budget_calendar.csv")
# isCarrier in site-11ty/src/_includes/archive/bills.js reads the same names; a motion is "carried by Voice Vote"
CARRIER_RE = re.compile(r"\bCarried by ([^.]+)\.")
# in 2027 the House committee is "P-12 Education" [SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.3]
EDUCATION_RE = re.compile(r"referred to (?:p-12 )?education\b|assigned to subcommittee on education\b", re.IGNORECASE)
# committees the deadline resolution exempts, besides joint ones [SRC:legislature/bills/2025R1_HCR15_enrolled.pdf p.1]
EXEMPT = {"HREV", "SFR", "HRULES", "SRULES", "HCOND", "SCOND"}
OTHER = {"H": "S", "S": "H"}
BILL = "MeasurePrefix,MeasureNumber"
# shortcut: House and Senate bills only; a resolution (HJR 1) needs its own steps once one matters to schools
BILLS_ONLY = "(MeasurePrefix eq 'HB' or MeasurePrefix eq 'SB')"


def bill_id(row):
    return f"{row['MeasurePrefix']}{row['MeasureNumber']}"


def by_bill(rows):
    out = {}
    for r in rows:
        out.setdefault(bill_id(r), []).append(r)
    return out


def on_list(bill, actions, include, exclude):
    if bill in exclude:
        return False
    return bill in include or any(EDUCATION_RE.search(a["ActionText"]) for a in actions)


def find_committee(text, chamber, committees, sub=False):
    """Code of the first committee a referral names, or None. sub: look for a subcommittee instead."""
    codes = {
        c["CommitteeName"].lower(): c["CommitteeCode"]
        for c in committees
        if c["HouseOfAction"] in (chamber, "J") and ("Subcommittee" in c["CommitteeType"]) == sub
    }
    names = "|".join(re.escape(n) for n in sorted(codes, key=len, reverse=True))  # "Revenue" is in longer names
    m = re.search(rf"\b{'on' if sub else 'to'} (?:the )?(?:committee on )?({names})\b", text, re.IGNORECASE)
    return codes[m[1].lower()] if m else None


class Walk:
    """Where a bill stands after each history entry. A `stage_...` method handles the stage of that name in
    tools/olis_action_stages.csv; a procedural entry changes nothing."""

    def __init__(self, origin, committees):
        self.origin, self.committees = origin, committees
        self.steps = dict.fromkeys(("committee", "first_chamber", "second_chamber", "governor"))
        self.reported = False  # out of its last committee
        self.passed, self.adopted = set(), set()  # chambers that passed the bill, and a conference report
        self.reopened = set()  # chambers whose vote on a conference report was reconsidered
        self.move("hearing", origin)

    def move(self, status, chamber=None, committee=None):
        self.status, self.chamber, self.committee, self.subcommittee = status, chamber, committee, None

    def chamber_step(self, chamber):
        return "first_chamber" if chamber == self.origin else "second_chamber"

    def stage_introduced(self, text, chamber, day):
        self.move("hearing", chamber, find_committee(text, chamber, self.committees))

    def stage_referred(self, text, chamber, day):
        if text.startswith("Motion to withdraw"):
            return self.move("floor-vote", chamber)
        rest = re.sub(r"\breferral\b.*?\brescinded\b", "", text, flags=re.IGNORECASE)
        committee = find_committee(rest, chamber, self.committees)
        if committee:
            self.reported = False
            self.move("hearing", chamber, committee)
        elif rest == text:
            raise ValueError("no committee of this session in the referral")
        elif self.reported:  # the committee it was headed for is off: straight to the floor
            self.move("floor-vote", chamber)

    def stage_hearing(self, text, chamber, day):
        if self.status == "hearing":
            self.status = "committee-vote"

    stage_work_session = stage_hearing

    def stage_subcommittee(self, text, chamber, day):
        self.subcommittee = None
        if text.startswith("Assigned"):
            self.subcommittee = find_committee(text, chamber, self.committees, sub=True)
            if not self.subcommittee:
                raise ValueError("no subcommittee of this session in the assignment")

    def stage_committee_report(self, text, chamber, day):
        if text.startswith("Minority"):
            return
        if chamber == self.origin and not self.steps["committee"]:
            self.steps["committee"] = day
        self.reported = True
        rest = re.sub(r"\bsubsequent referral to .*? be rescinded|\brescind subsequent referral to \w+", "", text)
        committee = None if "Referral denied" in text else find_committee(rest, chamber, self.committees)
        self.move("hearing" if committee else "floor-vote", chamber, committee)

    def stage_second_reading(self, text, chamber, day):
        self.move("floor-vote", chamber)

    stage_third_reading = stage_second_reading

    def stage_floor_passed(self, text, chamber, day):
        if chamber in self.reopened:
            self.reopened.discard(chamber)
            return self.adopt(chamber)
        if self.status == "conference" or self.adopted:
            return  # repassing a conference report, which stage_conference counts
        self.passed.add(chamber)
        self.steps[self.chamber_step(chamber)] = day
        if len(self.passed) == 2:
            self.move("passed-both")
        else:
            self.move("hearing", OTHER[chamber])

    def stage_floor_failed(self, text, chamber, day):
        self.move("stopped", chamber)

    def stage_reconsidered(self, text, chamber, day):
        if chamber in self.adopted | self.reopened:  # the vote on the conference report: the first passage stands
            self.adopted.discard(chamber)
            self.reopened.add(chamber)
        else:
            self.passed.discard(chamber)
            self.steps[self.chamber_step(chamber)] = None
        self.move("floor-vote", chamber)

    def stage_concurrence(self, text, chamber, day):
        self.move("conference" if "refused" in text else "passed-both")

    def stage_conference(self, text, chamber, day):
        if "adopted" in text:
            self.adopt(chamber)
        else:
            self.move("conference")

    def adopt(self, chamber):
        self.adopted.add(chamber)
        self.move("passed-both" if len(self.adopted) == 2 else "conference")

    def stage_signed_by_officers(self, text, chamber, day):
        self.move("passed-both")

    def stage_governor(self, text, chamber, day):
        if text.startswith("Governor signed"):
            self.stage_law(text, chamber, day)
        elif text.startswith("Governor vetoed"):
            self.move("stopped")
        elif text.startswith("Governor "):
            raise ValueError("not a signature or a veto")
        # else what followed a veto: stopped unless both chambers override it, and then it gets a chapter number

    def stage_law(self, text, chamber, day):
        self.steps["governor"] = self.steps["governor"] or day
        self.move("law")

    def stage_tabled(self, text, chamber, day):
        self.status = "stopped"

    def stage_ended(self, text, chamber, day):
        if text.startswith("At "):  # a desk: the committee is done with it, though the clerks entered no report
            self.committee = self.subcommittee = None
        self.status = "stopped"


def walk(actions, origin, stages, committees):
    """The bill's status, chamber, committee, subcommittee and steps after all its history entries."""
    w = Walk(origin, committees)
    for a in in_order(actions):
        text = a["ActionText"].strip()
        stage = stage_of(text, stages)
        try:
            if stage is None:
                raise ValueError("no pattern in tools/olis_action_stages.csv matches")
            if stage != "procedural":
                getattr(w, f"stage_{stage.replace('-', '_')}")(text, a["Chamber"], a["ActionDate"][:10])
        except ValueError as e:
            raise ValueError(f"{e}: {text!r}") from None
        if w.status == "law":  # final: clerk's entries and effective dates follow
            break
    return {k: getattr(w, k) for k in ("status", "chamber", "committee", "subcommittee", "steps")}


def in_order(actions):
    return sorted(actions, key=lambda a: (a["ActionDate"], a["MeasureHistoryId"]))


def passed_deadline(w, origin, deadline, today):
    """Whether a bill is stuck in its first chamber's policy committees, or never assigned, after their deadline."""
    code = w["committee"] or ""
    return bool(
        deadline
        and today > deadline
        and w["status"] in ("hearing", "committee-vote")
        and w["chamber"] == origin
        and not code.startswith("J")
        and code not in EXEMPT
    )


def next_meetings(items, meetings, now):
    """{bill: its next scheduled meeting after now ("YYYY-MM-DDTHH:MM", Salem time)}."""
    held = {(m["CommitteeCode"], m["MeetingDate"]) for m in meetings if m["MeetingStatus"] == "Scheduled"}
    out = {}
    for i in sorted(items, key=lambda i: i["MeetingDate"]):
        code, when = i["CommitteCode"], i["MeetingDate"][:16]  # sic: the API's spelling
        if when >= now and (code, i["MeetingDate"]) in held:
            out.setdefault(bill_id(i), {"date": when, "committee": code, "type": i["MeetingType"]})
    return out


def committee_votes(rows):
    """{bill: [{committee, date, votes: {"Aye": [names], ...}}]}; the API repeats a vote for each committee report."""
    items = {}
    for v in rows:
        key = (bill_id(v), v["MeetingDate"], v["CommitteeCode"], v["CommitteeAgendaItemId"])
        items.setdefault(key, {})[v["VoteName"]] = v["Meaning"]
    out = {}
    for (bill, when, code, _), names in sorted(items.items()):
        votes = {}
        for name, meaning in sorted(names.items()):
            votes.setdefault(meaning, []).append(name)
        out.setdefault(bill, []).append({"committee": code, "date": when[:10], "votes": votes})
    return out


def floor_votes(rows):
    """{bill: [{chamber, date, text, votes: {"Aye": [names], ...}}]}, in the order they were taken: each roll call of the
    full House or Senate, votes on motions included. text: the action voted on, in the Legislature's words."""
    calls = {}
    for v in sorted(rows, key=lambda v: (v["ActionDate"], v["MeasureHistoryId"], v["VoteName"])):
        calls.setdefault((bill_id(v), v["MeasureHistoryId"]), []).append(v)
    out = {}
    for (bill, _), cast in calls.items():
        votes = {}
        for v in cast:
            votes.setdefault(v["Vote"], []).append(v["VoteName"])
        first = cast[0]
        out.setdefault(bill, []).append(
            {
                "chamber": first["Chamber"],
                "date": first["ActionDate"][:10],
                "text": " ".join(first["ActionText"].split()),
                "votes": dict(sorted(votes.items())),
            }
        )
    return out


def sponsors(rows, names):
    """{"chief": [...], "regular": [...]}: legislators as the API writes them ("Rep Ruiz"), committees by name. A bill
    filed by request has neither; the requester's name can be a member of the public's, so it isn't asked for."""
    out = {"chief": [], "regular": []}
    for r in rows:
        who = r["LegislatoreCode"] or names.get(r["CommitteeCode"])  # sic: the API's spelling
        if who and who not in out[r["SponsorLevel"].lower()]:
            out[r["SponsorLevel"].lower()].append(who)
    return out


def documents(versions, analyses):
    """Links to the bill's texts, then to its staff summaries, impact statements and budget reports."""
    out = [{"name": d["VersionDescription"], "url": d["DocumentUrl"]} for d in versions]
    return out + [{"name": f"{d['DocumentType']} ({d['Version']})", "url": d["DocumentUrl"]} for d in analyses]


def pull(session, now):
    """What the API has on the session besides its measures and their history, by bill where it is about one."""
    this = f"SessionKey eq '{session}'"
    upcoming = f"{this} and MeetingDate ge datetime'{now}:00'"

    def rows(entity, select, filt=f"{this} and {BILLS_ONLY}"):
        return odata(entity, filt, f"{BILL},{select}")

    agenda = rows("CommitteeAgendaItems", "CommitteCode,MeetingDate,MeetingType", f"{upcoming} and {BILLS_ONLY}")
    meetings = odata("CommitteeMeetings", upcoming, "CommitteeCode,MeetingDate,MeetingStatus")
    committees = odata("Committees", this, "CommitteeCode,CommitteeName,HouseOfAction,CommitteeType")
    sessions = odata("LegislativeSessions", this, "SessionName,BeginDate")
    if not sessions:
        raise ValueError(f"the API's sessions don't include {session}")
    return {
        "session": sessions[0],
        "committees": committees,
        "names": {
            c["CommitteeCode"]: f"{c['CommitteeType']} {c['CommitteeName']}".replace(" On ", " on ", 1)
            for c in committees
        },
        "meetings": next_meetings(agenda, meetings, now),
        "votes": committee_votes(
            rows("CommitteeVotes", "CommitteeAgendaItemId,CommitteeCode,MeetingDate,VoteName,Meaning")
        ),
        "floor_votes": floor_votes(
            rows("MeasureVotes", "MeasureHistoryId,Chamber,ActionDate,ActionText,VoteName,Vote")
        ),
        "sponsors": by_bill(rows("MeasureSponsors", "LegislatoreCode,CommitteeCode,SponsorLevel")),
        "versions": by_bill(rows("MeasureDocuments", "VersionDescription,DocumentUrl")),
        "analyses": by_bill(rows("MeasureAnalysisDocuments", "DocumentType,Version,DocumentUrl")),
    }


def entry(bill, measure, w, actions, api):
    """One bill's record in the data file. w: its walk; api: pull()'s answer."""
    names = api["names"]
    history = [
        {"date": a["ActionDate"][:10], "chamber": a["Chamber"], "text": " ".join(a["ActionText"].split())}
        for a in in_order(actions)
    ]
    meeting = api["meetings"].get(bill)
    return {
        "bill": bill,
        "catch_line": " ".join((measure["CatchLine"] or "").split()),
        "lc": measure["LCNumber"],
        **w,
        "committee": names.get(w["committee"]),
        "subcommittee": names.get(w["subcommittee"]),
        "last_action": history[-1] if history else None,
        "next_meeting": meeting and meeting | {"committee": names[meeting["committee"]]},
        "chapter": measure["ChapterNumber"],
        "sponsors": sponsors(api["sponsors"].get(bill, []), names),
        "committee_votes": [v | {"committee": names[v["committee"]]} for v in api["votes"].get(bill, [])],
        "floor_votes": api["floor_votes"].get(bill, []),
        "documents": documents(api["versions"].get(bill, []), api["analyses"].get(bill, [])),
        "history": history,
    }


def build(session, measures, old, lists, now):
    """The data file's contents, or None when no bill is on the list yet. measures: the session's rows; old: its file
    as it is, {} if none; lists: bill_lists(); now: "YYYY-MM-DDTHH:MM", Salem time."""
    include, exclude = lists
    history = by_bill(
        odata(
            "MeasureHistoryActions",
            f"SessionKey eq '{session}' and {BILLS_ONLY}",
            f"{BILL},MeasureHistoryId,Chamber,ActionDate,ActionText",
        )
    )
    measures = {bill_id(m): m for m in measures if m["MeasurePrefix"] in ("HB", "SB")}
    listed = {b for b in measures if on_list(b, history.get(b, []), include, exclude)}
    before = {b["bill"] for b in old.get("bills", [])}
    if gone := (before | include) - exclude - listed:
        raise ValueError(f"not in the API's answer: {', '.join(sorted(gone))} (to drop a bill, exclude it in {LIST})")
    if not listed:
        return None
    api, stages, deadline = pull(session, now), load_stages(), adopted_deadline(session)
    out = []
    for b in sorted(listed, key=lambda b: (b[:2], int(b[2:]))):
        actions = history.get(b, [])
        try:
            w = walk(actions, b[0], stages, api["committees"])
        except ValueError as e:
            raise ValueError(f"{b}: {e}") from None
        if passed_deadline(w, b[0], deadline, now[:10]):
            w["status"] = "past-deadline"
        out.append(entry(b, measures[b], w, actions, api))
    return {
        "session": session,
        "name": api["session"]["SessionName"],
        "start": api["session"]["BeginDate"][:10],
        "refreshed": now[:10],
        "first_chamber_deadline": deadline,
        "bills": out,
    }


def in_window(now):
    """The API's use agreement allows a full refresh once a day, 5 p.m. to 6 a.m. Pacific
    [SRC:legislature/open-data/acceptable_use_agreement.pdf p.1]."""
    return now.hour >= 17 or now.hour < 6


def read_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def is_legislator(label):
    """Whether a sponsor or voter, as the API writes them, is a legislator ("Rep Ruiz") and not a committee."""
    return label.startswith(("Rep ", "Sen "))


def carriers(action):
    """The labels of who carried a bill to its floor vote: "Third reading. Carried by McIntire, Ruiz. Passed."."""
    names = CARRIER_RE.search(action["text"])
    office = "Rep" if action["chamber"] == "H" else "Sen"
    return [f"{office} {name}" for name in names[1].split(", ")] if names else []


def bill_labels(bills):
    """Every legislator's label on the bills, as sponsor or carrier, or in a committee or floor vote."""
    lists = [names for b in bills for names in b["sponsors"].values()]
    lists += [names for b in bills for v in b["committee_votes"] + b["floor_votes"] for names in v["votes"].values()]
    lists += [carriers(a) for b in bills for a in b["history"]]
    return {n for names in lists for n in names if is_legislator(n)}


def read_bill_files():
    """Every session's data file."""
    out = []
    for name in sorted(os.listdir(OUT)) if os.path.isdir(OUT) else []:
        with open(os.path.join(OUT, name), encoding="utf-8") as f:
            out.append(json.load(f))
    return out


def unknown_labels(session, bills, memberships):
    """The bills' labels with no seat in the session. memberships: legislative_memberships.json's rows."""
    return sorted(bill_labels(bills) - {m["label"] for m in memberships if m["session"] == session})


def adopted_deadline(session):
    """The first-chamber committee deadline of a regular session, once the Legislature has adopted it, or None."""
    row = f"first-chamber-deadline-{session[:4]}"
    rows = read_csv(CALENDAR) if session.endswith("R1") else []
    return next((r["start"] for r in rows if r["id"] == row and r["status"] != "tentative"), None)


def bill_lists(session):
    """(include, exclude): ids of the session's House and Senate bills in bill_notes.csv and the reviewed list."""
    rows = [r for r in read_csv(LIST) if r["session"] == session]
    include = {r["bill"] for r in rows if r["list"] == "include"}
    include |= {r["id"].split("-")[1] for r in read_csv(NOTES) if r["id"].startswith(f"{session}-")}
    return include, {r["bill"] for r in rows if r["list"] == "exclude"}


def main(argv=None, now=None):
    ap = argparse.ArgumentParser()
    which = ap.add_mutually_exclusive_group()
    which.add_argument("--measures")
    which.add_argument("--session")
    args = ap.parse_args(argv)
    now = now or datetime.datetime.now(zoneinfo.ZoneInfo("America/Los_Angeles"))
    if not in_window(now):
        print("::warning::Bill status not refreshed: outside 5 p.m. to 6 a.m. Pacific, the API's hours for it.")
        return 0
    # shortcut: the first `measures` row; two sessions at once (2027R1, 2027S1) would need a run for each
    url = next(r["url"] for r in read_csv(FEEDS) if r["kind"] == "measures")
    session = re.search(r"SessionKey%20eq%20'(\w+)'", url)[1]
    if args.session:
        url, session = url.replace(session, args.session), args.session
    if args.measures:
        with open(args.measures, "rb") as f:
            data = f.read()
    else:
        data = download(url)[0]
    data = json.loads(data)
    if data.get("odata.nextLink"):
        raise ValueError("the measures feed's answer has a second page, which nothing reads yet")
    measures = data["value"]
    path, old = os.path.join(OUT, f"{session}.json"), {}
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            old = json.load(f)
    if args.session and not measures:
        raise ValueError(f"the API has no {session} bills")
    if not measures and not old:
        print(f"no {session} bills filed yet")
        return 0
    new = build(session, measures, old, bill_lists(session), now.isoformat()[:16])
    if new is None:
        print(f"none of the {len(measures)} {session} measures is on the list yet")
        return 0
    if args.session and (still := [b["bill"] for b in new["bills"] if b["status"] not in ("law", "stopped")]):
        raise ValueError(f"no ending in the history of {', '.join(still)}; --session is for a session that is over")
    with open(os.path.join(LEGISLATURE, "legislative_memberships.json"), encoding="utf-8") as f:
        memberships = json.load(f)
    if unknown := unknown_labels(session, new["bills"], memberships):
        raise ValueError(f"no seat in {session} for {', '.join(unknown)}: add a row to tools/olis_left_members.csv")
    head = {k: v for k, v in new.items() if k != "bills"}
    # one bill per line, so a day's diff shows the bills that changed
    lines = ",\n".join(json.dumps(b, ensure_ascii=False) for b in new["bills"])
    with open(path, "w", encoding="utf-8") as f:
        f.write(f'{json.dumps(head)[:-1]}, "bills": [\n{lines}\n]}}\n')
    print(f"{session}: {len(new['bills'])} bills on the list, of {len(measures)} measures")
    return 0


if __name__ == "__main__":
    sys.exit(main())
