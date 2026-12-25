#!/usr/bin/env python3
"""Write analysis/data/bill_status.json: every education bill of the session and where it stands, from OLIS.

    python3 tools/olis_bills.py [--measures measures.json]

The session is the one in watch/feeds.csv's `measures` row. --measures is that row's response, saved by
tools/watch_sources.py in the same Action so the list of bills is pulled once; without it, the row's URL is downloaded.
The rest comes from the Legislature's OData API: bill history, committees, sponsors, committee votes, agenda items and
document links. No query asks for a field that can name a member of the public.

A bill is listed if its history has a referral to Education or an assignment to Ways and Means' Education subcommittee,
or it is in analysis/bills.csv or an `include` row of tools/olis_bill_list.csv; an `exclude` row there takes it off
(adr/20261224-0819-olis-api-bill-tracking.md). Its status is a walk through its history, one entry at a time, by the
stage patterns in tools/olis_action_stages.csv:

    hearing         waiting for a hearing          passed-both     passed both chambers
    committee-vote  heard, waiting for a vote      law             signed, or has a chapter number
    floor-vote      waiting for a floor vote       stopped         adjourned, tabled, vetoed or voted down
    conference      in conference committee        past-deadline   past the committee deadline

It exits non-zero, writing nothing, when the API doesn't answer, an action has wording it can't place, or a bill
listed before is gone. It writes nothing, and exits 0, outside the hours the API's use agreement allows a full refresh,
and until the session has bills on the list (the last session's stay). Runs daily in the watch-sources Action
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
from common import ANALYSIS, ROOT
from derive_bill_stages import load_stages, stage_of
from fetch_sources import download
from olis_calendar import odata

FEEDS = os.path.join(ROOT, "watch", "feeds.csv")
OUT = os.path.join(ANALYSIS, "data", "bill_status.json")
LIST = os.path.join(ROOT, "tools", "olis_bill_list.csv")
BILLS = os.path.join(ANALYSIS, "bills.csv")
CALENDAR = os.path.join(ANALYSIS, "data", "budget_calendar.csv")
EDUCATION_RE = re.compile(r"referred to education\b|assigned to subcommittee on education\b", re.IGNORECASE)
# committees the deadline resolution exempts, besides joint ones [SRC:legislature/bills/2025R1_HCR15_enrolled.pdf p.1]
EXEMPT = {"HREV", "SFR", "HRULES", "SRULES", "HCOND", "SCOND"}
OTHER = {"H": "S", "S": "H"}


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
    tools/olis_action_stages.csv; a stage without one (procedural) changes nothing."""

    def __init__(self, origin, committees):
        self.origin, self.committees = origin, committees
        self.steps = dict.fromkeys(("committee", "first_chamber", "second_chamber", "governor"))
        self.reported = False  # out of its last committee
        self.passed, self.adopted = set(), set()  # chambers that passed the bill, and a conference report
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
        if self.status == "conference":  # repassing the conference report; stage_conference counts the chambers
            return
        self.passed.add(chamber)
        self.steps[self.chamber_step(chamber)] = day
        if len(self.passed) == 2:
            self.move("passed-both")
        else:
            self.move("hearing", OTHER[chamber])

    def stage_floor_failed(self, text, chamber, day):
        self.move("stopped", chamber)

    def stage_reconsidered(self, text, chamber, day):
        self.passed.discard(chamber)
        self.steps[self.chamber_step(chamber)] = None
        self.move("floor-vote", chamber)

    def stage_concurrence(self, text, chamber, day):
        self.move("conference" if "refused" in text else "passed-both")

    def stage_conference(self, text, chamber, day):
        if "adopted" in text:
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

    stage_ended = stage_tabled


def walk(actions, origin, stages, committees):
    """The bill's status, chamber, committee, subcommittee and steps after all its history entries."""
    w = Walk(origin, committees)
    for a in in_order(actions):
        text = a["ActionText"].strip()
        stage = stage_of(text, stages)
        try:
            if stage is None:
                raise ValueError("no pattern in tools/olis_action_stages.csv matches")
            if handle := getattr(w, f"stage_{stage.replace('-', '_')}", None):
                handle(text, a["Chamber"], a["ActionDate"][:10])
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


def build(session, measures, old, deadline, include, exclude, now):
    """The data file's contents. measures: the session's rows; old: the file as it is; now: "YYYY-MM-DDTHH:MM"."""
    this = f"SessionKey eq '{session}'"
    bills_only = f"{this} and (MeasurePrefix eq 'HB' or MeasurePrefix eq 'SB')"
    bill = "MeasurePrefix,MeasureNumber"
    history = by_bill(
        odata("MeasureHistoryActions", bills_only, f"{bill},MeasureHistoryId,Chamber,ActionDate,ActionText")
    )
    measures = {bill_id(m): m for m in measures}
    # shortcut: House and Senate bills only; a resolution (HJR 1) needs its own steps once one matters to schools
    listed = [
        b
        for b, m in measures.items()
        if m["MeasurePrefix"] in ("HB", "SB") and on_list(b, history.get(b, []), include, exclude)
    ]
    wanted = {b["bill"] for b in old["bills"]} if old.get("session") == session else set()
    if gone := (wanted | include) - exclude - set(listed):
        raise ValueError(f"not in the API's answer: {', '.join(sorted(gone))} (to drop a bill, exclude it in {LIST})")
    if not listed:
        return None

    def rows(entity, select, filt=bills_only):
        return by_bill(odata(entity, filt, f"{bill},{select}"))

    committees = odata("Committees", this, "CommitteeCode,CommitteeName,HouseOfAction,CommitteeType")
    names = {
        c["CommitteeCode"]: f"{c['CommitteeType']} {c['CommitteeName']}".replace(" On ", " on ", 1) for c in committees
    }
    upcoming = f"{this} and MeetingDate ge datetime'{now}:00'"
    meetings = odata("CommitteeMeetings", upcoming, "CommitteeCode,MeetingDate,MeetingStatus")
    agenda = odata(
        "CommitteeAgendaItems", f"{upcoming} and MeasurePrefix ne null", f"{bill},CommitteCode,MeetingDate,MeetingType"
    )
    votes = committee_votes(
        odata("CommitteeVotes", bills_only, f"{bill},CommitteeAgendaItemId,CommitteeCode,MeetingDate,VoteName,Meaning")
    )
    backers = rows("MeasureSponsors", "LegislatoreCode,CommitteeCode,SponsorLevel")
    versions = rows("MeasureDocuments", "VersionDescription,DocumentUrl")
    analyses = rows("MeasureAnalysisDocuments", "DocumentType,Version,DocumentUrl")
    coming, stages, out = next_meetings(agenda, meetings, now), load_stages(), []
    for b in sorted(listed, key=lambda b: (b[:2], int(b[2:]))):
        try:
            w = walk(history.get(b, []), b[0], stages, committees)
        except ValueError as e:
            raise ValueError(f"{b}: {e}") from None
        if passed_deadline(w, b[0], deadline, now[:10]):
            w["status"] = "past-deadline"
        entries = [
            {"date": a["ActionDate"][:10], "chamber": a["Chamber"], "text": " ".join(a["ActionText"].split())}
            for a in in_order(history.get(b, []))
        ]
        meeting = coming.get(b)
        out.append(
            {
                "bill": b,
                "catch_line": " ".join((measures[b]["CatchLine"] or "").split()),
                **w,
                "committee": names.get(w["committee"]),
                "subcommittee": names.get(w["subcommittee"]),
                "last_action": entries[-1] if entries else None,
                "next_meeting": meeting and meeting | {"committee": names[meeting["committee"]]},
                "chapter": measures[b]["ChapterNumber"],
                "sponsors": sponsors(backers.get(b, []), names),
                "committee_votes": [v | {"committee": names[v["committee"]]} for v in votes.get(b, [])],
                "documents": documents(versions.get(b, []), analyses.get(b, [])),
                "history": entries,
            }
        )
    return {"session": session, "refreshed": now[:10], "first_chamber_deadline": deadline, "bills": out}


def in_window(now):
    """The API's use agreement allows a full refresh once a day, 5 p.m. to 6 a.m. Pacific
    [SRC:legislature/open-data/acceptable_use_agreement.pdf p.1]."""
    return now.hour >= 17 or now.hour < 6


def read_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def adopted_deadline(session):
    """The first-chamber committee deadline of a regular session, once the Legislature has adopted it, or None."""
    row = f"first-chamber-deadline-{session[:4]}"
    rows = read_csv(CALENDAR) if session.endswith("R1") else []
    return next((r["start"] for r in rows if r["id"] == row and r["status"] != "tentative"), None)


def bill_lists(session):
    """(include, exclude): bill ids of the session from bills.csv and the reviewed list."""
    rows = [r for r in read_csv(LIST) if r["session"] == session]
    ours = {f"{r['number'].replace(' ', '')}" for r in read_csv(BILLS) if r["session"] == session}
    return ours | {r["bill"] for r in rows if r["list"] == "include"}, {
        r["bill"] for r in rows if r["list"] == "exclude"
    }


def main(argv=None, now=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--measures")
    args = ap.parse_args(argv)
    now = now or datetime.datetime.now(zoneinfo.ZoneInfo("America/Los_Angeles"))
    if not in_window(now):
        print("::warning::Bill status not refreshed: outside 5 p.m. to 6 a.m. Pacific, the API's hours for it.")
        return 0
    # shortcut: the first `measures` row; a special session (2027S1) needs its own data file
    url = next(r["url"] for r in read_csv(FEEDS) if r["kind"] == "measures")
    session = re.search(r"SessionKey%20eq%20'(\w+)'", url)[1]
    if args.measures:
        with open(args.measures, "rb") as f:
            data = f.read()
    else:
        data = download(url)[0]
    measures = json.loads(data)["value"]
    old = {}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            old = json.load(f)
    if not measures and old.get("session") != session:
        print(f"no {session} bills filed yet")
        return 0
    new = build(session, measures, old, adopted_deadline(session), *bill_lists(session), now.isoformat()[:16])
    if new is None:
        print(f"none of the {len(measures)} {session} measures is on the list yet")
        return 0
    head = {k: v for k, v in new.items() if k != "bills"}
    # one bill per line, so a day's diff shows the bills that changed
    lines = ",\n".join(json.dumps(b, ensure_ascii=False) for b in new["bills"])
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(f'{json.dumps(head)[:-1]}, "bills": [\n{lines}\n]}}\n')
    print(f"{session}: {len(new['bills'])} bills on the list, of {len(measures)} measures")
    return 0


if __name__ == "__main__":
    sys.exit(main())
