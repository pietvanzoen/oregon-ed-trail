import json
import os
import re
import subprocess
import unittest

from helpers import ArchiveTest


class CheckCitations(ArchiveTest):
    def test_src_and_news(self):
        self.write(
            "analysis/a.md", "Good [SRC:gov/test_page.html] pending [SRC:gov/not_fetched.pdf p.2] news [NEWS:NEWS-1]\n"
        )
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "1 warnings" in r.stdout and "pending (queued" in r.stdout, r.stdout
        self.write("analysis/b.md", "Bad [SRC:gov/nope.pdf p.1] [NEWS:NEWS-404]\n")
        self.write("analysis/c.csv", "year,amount,source\n2027,1,\n")
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1 and r.stdout.count("ERROR") == 3, r.stdout

    def test_updates_csv_and_pr(self):
        # What's new: updates.csv has its own columns (no source); --pr wants a row for a PR touching analysis/
        self.write("analysis/a.md", "Good [SRC:gov/test_page.html]\n")
        self.write(
            "analysis/updates.csv",
            "date,text,page,pr,kind\n2026-11-21,Ok,a.md,5,site\nNov 21,,nope.md,x,news\n2026-11-21,Ok edited,a.md,5,site\n2026-11-21,Ok,a.md,5,research\nbad,row,a.md,5,site,extra\n",
        )
        r = self.run_tool("check_citations.py")
        assert "updates.csv:4: same date, pr, page and kind as line 2" in r.stdout, r.stdout
        assert "updates.csv:6: more fields" in r.stdout and "Traceback" not in r.stderr, r.stdout + r.stderr
        assert r.returncode == 1 and r.stdout.count("ERROR") == 8 and "no 'source'" not in r.stdout, r.stdout
        # page: several pages split by ";", each a file under analysis/ or, for a page with no file, its address on the site
        head = "date,text,page,pr,kind\n"
        self.write("analysis/updates.csv", head + "2026-11-21,Ok,a.md#x; /bills/;/,5,site\n")
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0, r.stdout
        self.write("analysis/updates.csv", head + "2026-11-21,Ok,a.md;nope.md;/bills,5,site\n")
        r = self.run_tool("check_citations.py")
        assert "updates.csv:2: page nope.md isn't" in r.stdout and "page /bills isn't" in r.stdout, r.stdout
        assert r.stdout.count("ERROR") == 2, r.stdout
        self.write("analysis/updates.csv", "date,text,page,pr,kind\n2026-11-21,Ok,a.md,5,research\n")
        git = ["git", "-C", self.root, "-c", "user.email=t@t", "-c", "user.name=t"]
        subprocess.run(git + ["init", "-q", "-b", "main"], check=True)
        subprocess.run(git + ["add", "-A"], check=True)
        subprocess.run(git + ["commit", "-qm", "base"], check=True)
        subprocess.run(git + ["checkout", "-qb", "pr"], check=True)
        self.write("RESEARCH.md", "not under analysis/\n")
        subprocess.run(git + ["add", "-A"], check=True)
        subprocess.run(git + ["commit", "-qm", "q"], check=True)
        assert self.run_tool("check_citations.py", "--pr", "7", "--base", "main").returncode == 0
        self.write("analysis/a.md", "More.\n", mode="a")
        subprocess.run(git + ["commit", "-qam", "a"], check=True)
        r = self.run_tool("check_citations.py", "--pr", "7", "--base", "main")
        assert r.returncode == 1 and "no row with pr 7" in r.stdout and "analysis/a.md" in r.stdout, r.stdout
        self.write("analysis/updates.csv", "2026-11-22,More,a.md,7,correction\n", mode="a")
        subprocess.run(git + ["commit", "-qam", "row"], check=True)
        assert self.run_tool("check_citations.py", "--pr", "7", "--base", "main").returncode == 0

    def test_bill_years(self):
        # a bill no mention on the page gives a year warns, once, at its first line; one inside a quote never does
        def warned(text, path="analysis/a.md"):
            self.write(path, text)
            out = self.run_tool("check_citations.py").stdout
            return re.findall(r"warn  (\S+): ([SH]B \d+) has no year", out)

        assert warned("One.\n\nSenate\nBill 5 passed. SB 5 too.\n") == [("analysis/a.md:3", "SB 5")]
        assert warned("SB 5 passed.\n\n**Senate Bill 5** (2025) and HB 6 of 2023.\n") == []
        assert warned("SB 5 (Oregon Laws 2018, chapter 3), HB 6 B (2025, chapter 4).\n") == []
        assert warned("SB 5 (2025-27 budget).\n") == [("analysis/a.md:1", "SB 5")]
        assert warned('They said "we back SB 5" and “HB 6”.\n\n`SB 7` [SRC:gov/SB 8.pdf]\n') == []
        assert warned("Text.\n\n## Related bills\n\nHB 6\n") == []
        self.write("analysis/a.md", "Text.\n")
        # a glossary row is a page of its own: another row's year doesn't date it
        src = "[SRC:gov/test_page.html]"
        rows = f"term,tooltip,definition,source\nA,Tip,SB 5 (2025) did it,{src}\nB,Tip,SB 5 did it,{src}\n"
        assert warned(rows, "analysis/glossary.csv") == [("analysis/glossary.csv:3", "SB 5")]
        # a row with a field too many (an unquoted comma) still gets checked
        assert warned(f"{rows}C,Tip,SB 6 did it,{src},extra\n", "analysis/glossary.csv")[1:] == [
            ("analysis/glossary.csv:4", "SB 6")
        ]
        os.remove(os.path.join(self.root, "analysis/glossary.csv"))
        rows = f"committee,what_it_does,source\nHED,SB 5 (2025),{src}\nSED,SB 5,{src}\n"
        assert warned(rows, "analysis/committee_notes.csv") == [("analysis/committee_notes.csv:3", "SB 5")]

    def test_people_and_positions(self):
        # people_notes.csv area must be on the member page it cites (zero-width spaces ignored; no page, no check);
        # a position's actor is a people_notes.csv id or an organization's name, with a known venue and a date
        # any cited member page may hold the area (election results live there too); district labels in text
        # ("D-District 22 (N/NE Portland)") must match a people_notes.csv row or a member page cited on the line
        pages = {
            "doe": "Democrat - District 22 - N/NE\u200b Portland\n",
            "roe": "Democrat - District 22 - N/NE\u200b Portland\n",
            "results": "State Representative, District 27: results\n",
            "lc": "Republican - District 5 - Lincoln City\n",
        }
        for m, txt in pages.items():
            self.write(f"sources/legislature/members/{m}.html", "x")
            self.write(f"sources/legislature/members/{m}.html.txt", txt)
        res, doe = "[SRC:legislature/members/results.html]", "[SRC:legislature/members/doe.html]"
        self.write(
            "analysis/people/people_notes.csv",
            "id,name,office,party,district,area,source\nkotek,Tina Kotek,Governor,,,Statewide,[NEWS:NEWS-1]\n"
            f"doe,,,,,N/NE Portland,{doe}\n"
            "roe,Ray Roe,House,D,22,North and Northeast Portland,[SRC:legislature/members/roe.html]\n"
            f"poe,Pat Poe,House,D,27,N/NE Portland,{res} {doe}\n"
            f"zoe,Zed Zoe,House,D,27,Nowhere,{res} {doe}\n"
            "moe,,,,,Hood & Sandy,[NEWS:NEWS-1]\n",
        )
        # doe and moe are in the generated files, which hold their party and district
        self.write(
            "analysis/data/legislature/people.json", '[{"id": "doe", "name": "Jane"}, {"id": "moe", "name": "M"}]'
        )
        self.write(
            "analysis/data/legislature/legislative_memberships.json",
            json.dumps(
                [
                    {"session": "2025R1", "label": "Rep Doe", "person": "doe", "party": "D", "district": "40"},
                    {"session": "2027R1", "label": "Sen Doe", "person": "doe", "party": "D", "district": "22"},
                    {"session": "2027R1", "label": "Rep Moe", "person": "moe", "party": "R", "district": "9"},
                ]
            ),
        )
        paras = [
            "Sen. Jane Doe, D-District 22 (N/NE Portland), spoke.",  # 1
            "Sen. Al Low, R-District 5 (Lincoln City), sponsored it [SRC:legislature/members/lc.html].",  # 3
            "Rep. Mo Moe, R-District 9 (Hood and Sandy), voted.",  # 5
            "Sen. Jane Doe, D-District 22 (Southeast Portland), spoke.",  # 7
            "Rep. Ed Eby, R-District 9 (Lincoln City), voted.",  # 9
            "Sen. Jane Doe, D-District 22 (North and Northeast Portland), spoke.",  # 11
            "Sen. Al Low, R-District 99 (Lincoln City), sponsored it [SRC:legislature/members/lc.html].",  # 13
            "Sen. Al Low, R-District 5 (Lincoln), sponsored it [SRC:legislature/members/lc.html].",  # 15
            "Sen. Al Low, D-District 5 (Lincoln City), sponsored it [SRC:legislature/members/lc.html].",  # 17
            "Sen. Jane Doe, D-District 22\n(SE Portland), spoke.",  # 19: wrapped
            "Rep. Jane Doe, D-District 40 (N/NE Portland), spoke.",  # 22: her seat before this one
        ]
        self.write("analysis/notes.md", "\n\n".join(paras))
        self.write(
            "analysis/positions.csv",
            "actor,date,stance,source,venue\nkotek,2026-11,s,[NEWS:NEWS-1],remarks\n"
            "lieber,soon,s,[NEWS:NEWS-404],testimony\nPortland Public Schools,2026,s,[NEWS:NEWS-1],blog\n"
            "kotek,2026-11-06,s,[NEWS:NEWS-1],\n",
        )
        out = self.run_tool("check_citations.py").stdout
        for msg in (
            "actor lieber isn't an id",
            "positions.csv:3: date must be",
            "unknown NEWS id NEWS-404",
            "positions.csv:4: venue must be one of",
            "positions.csv:5: venue must be one of",
            "people_notes.csv:4: area 'North and Northeast Portland' isn't on legislature/members/roe.html",
            "people_notes.csv:6: area 'Nowhere' isn't on legislature/members/results.html or legislature/members/doe.html",
            "analysis/notes.md:7: district label 'D-District 22 (Southeast Portland)'",
            "analysis/notes.md:9: district label 'R-District 9 (Lincoln City)'",
            "analysis/notes.md:13: district label 'R-District 99 (Lincoln City)'",  # the page is District 5's
            "analysis/notes.md:15: district label 'R-District 5 (Lincoln)'",  # part of the page's label
            "analysis/notes.md:17: district label 'D-District 5 (Lincoln City)'",  # the page's member is a Republican
            "analysis/notes.md:19: district label 'D-District 22 (SE Portland)'",
            "analysis/notes.md:22: district label 'D-District 40 (N/NE Portland)'",
        ):
            assert msg in out, (msg, out)
        assert "people_notes.csv:5" not in out and "notes.md:1:" not in out and "notes.md:3:" not in out, out
        assert "notes.md:5:" not in out and "notes.md:11:" not in out, out  # "&" and compass words (STYLE.md, Names)
        assert "Portland Public Schools" not in out, out  # an organization's name is a valid actor
        assert "positions.csv:2: venue" not in out and "positions.csv:3: venue" not in out, out
        assert "people_notes.csv:2" not in out and "people_notes.csv:3" not in out, out

    def test_quotes_point_to_people_and_mechanisms(self):
        # a quote's person is a legislator, a people_notes.csv row or a committee we describe; its mechanisms are a list
        self.write("analysis/data/legislature/people.json", '[{"id": "doe", "name": "Jane Doe"}]')
        self.write(
            "analysis/people/people_notes.csv", "id,name,office,source\nkotek,Tina Kotek,Governor,[NEWS:NEWS-1]\n"
        )
        self.write(
            "analysis/committee_notes.csv",
            "committee,short_name,what_it_does,source\nJPEA,The Committee,Reports,[NEWS:NEWS-1]\n",
        )
        self.write(
            "analysis/mechanisms.csv",
            "id,name,kind,legal_basis,set_by,baseline,baseline_row,baseline_source,term,page,source\n"
            "esf,Fund,fund,,x,x,,[NEWS:NEWS-1],,reserves,[NEWS:NEWS-1]\n",
        )
        rows = [
            ("doe", ["esf"]),
            ("kotek", []),
            ("JPEA", ["esf"]),
            ("Tina Kotek", []),
            ("kotek", ["esf", "nope"]),
            ("kotek", "esf"),
            ("kotek", ["esf;esf"]),
            ("kotek", [""]),
            ("kotek", [1]),
            ("kotek", None),
        ]
        quotes = [
            {"person": p, "date": "2026", "quote": "q", "cite": "[NEWS:NEWS-1]", "mechanisms": m} for p, m in rows
        ]
        del quotes[-1]["mechanisms"]
        self.write("analysis/people/quotes_all.jsonl", "".join(json.dumps(q) + "\n" for q in quotes))
        out = self.run_tool("check_citations.py").stdout
        for msg in (
            "quotes_all.jsonl:4: person Tina Kotek isn't an id",
            "quotes_all.jsonl:5: mechanism nope isn't in analysis/mechanisms.csv",
            "quotes_all.jsonl:7: mechanism esf;esf isn't in",
            "quotes_all.jsonl:8: mechanism  isn't in",
            "quotes_all.jsonl:9: mechanism 1 isn't in",
            "quotes_all.jsonl:6: mechanisms must be a list",
            "quotes_all.jsonl:10: mechanisms must be a list",
        ):
            assert msg in out, (msg, out)
        assert not re.search(r"quotes_all\.jsonl:[123]:", out) and out.count("quotes_all.jsonl:") == 7, out

    def test_notes_on_people_and_labels_on_bills(self):
        # a note is about someone who exists and never repeats a generated field; every sponsor and voter on a saved
        # bill has a seat in that session
        self.write("analysis/data/legislature/people.json", '[{"id": "doe", "name": "Jane Doe"}]')
        seat = {"session": "2025R1", "label": "Sen Doe", "person": "doe", "party": "D", "district": "22"}
        later = seat | {"session": "2026R1", "label": "Sen Roy", "person": "roy"}
        self.write("analysis/data/legislature/legislative_memberships.json", json.dumps([seat, later]))
        head = "id,name,office,district,party,official_page,source\n"
        self.write(
            "analysis/people/people_notes.csv",
            head
            + "doe,,,,,,[NEWS:NEWS-1]\n"  # 2
            + "roe,,,,,,[NEWS:NEWS-1]\n"  # 3: nobody
            + "kotek,Tina Kotek,Governor,,,,[NEWS:NEWS-1]\n"  # 4
            + "poe,Pat Poe,,,,,[NEWS:NEWS-1]\n",  # 5: no office
        )

        def bill(chief, voter):
            vote = {"committee": "House Committee on Education", "date": "2025-02-19", "votes": {"Aye": [voter]}}
            sponsors = {"chief": [chief], "regular": ["House Committee on Education"]}
            return {"bill": "HB1", "sponsors": sponsors, "committee_votes": [vote], "floor_votes": [], "history": []}

        def status(session, *labels):
            data = json.dumps({"session": session, "bills": [bill(*labels)]})
            self.write(f"analysis/data/bills/{session}.json", data)

        status("2025R1", "Sen Doe", "Rep Gone")
        status("2026R1", "Sen Doe", "Sen Doe")  # her label is from another session
        out = self.run_tool("check_citations.py").stdout
        assert "people_notes.csv:3: roe isn't in" in out and "people_notes.csv:5: poe isn't in" in out, out
        assert "people_notes.csv:2" not in out and "people_notes.csv:4" not in out, out
        assert "2025R1.json: no seat in the session for Rep Gone;" in out, out
        assert "2026R1.json: no seat in the session for Sen Doe;" in out, out

        status("2025R1", "Sen Doe", "Sen Doe")
        os.remove(f"{self.root}/analysis/data/bills/2026R1.json")
        self.write("analysis/people/people_notes.csv", head + "doe,Jane Doe,,22,,,[NEWS:NEWS-1]\n")
        out = self.run_tool("check_citations.py").stdout
        assert "people_notes.csv:2: doe is in analysis/data/legislature/, so leave name, district empty" in out, out
        assert "no seat" not in out, out
        # someone first listed in the newest two years only gets a warning, so the refresh that adds them can't stop the
        # site; an interim comes last, after the even year's session
        rows = [seat | {"person": "abe"}, seat | {"session": "2028R1"}, seat | {"session": "2027I1"}]
        self.write("analysis/data/legislature/legislative_memberships.json", json.dumps(rows))
        os.remove(f"{self.root}/analysis/data/bills/2025R1.json")
        out = self.run_tool("check_citations.py").stdout
        assert "people_notes.csv:2: doe is in" in out and "0 errors" in out, out

    def test_mechanisms_proposals_bills(self):
        # mechanisms, proposals and bills (RESEARCH.md, "The model"): ids agree, every mechanism has a cited
        # baseline and a page that lists it, and topics list only mechanisms that exist
        def topic(name, mechs):
            lst = "mechanisms:\n" + "".join(f"  - {m}\n" for m in mechs) if mechs else ""
            self.write(
                f"analysis/topics/{name}.md",
                f"---\nsummary: >\n  About 4% of students. Most are small.\ndescription: D.\ngroup: How much\n{lst}---\n# {name}\n\n"
                "## Analysis\n\nText.\n\n## What the sources say\n\n- A fact [SRC:gov/test_page.html].\n\n## Derived figures\n",
            )

        topic("t1", ["m1", "m3", "ghost"])
        topic("t2", [])
        self.write(
            "analysis/glossary.csv",
            "term,full_name,kind,tooltip,definition,source\nSSF,State School Fund,acronym,t,d,[NEWS:NEWS-1]\n",
        )
        self.write("analysis/data/d.csv", "id,v,source\nr1,1,[NEWS:NEWS-1]\n")
        self.write("analysis/people/people_notes.csv", "id,name,area,source\nkotek,Tina Kotek,,[NEWS:NEWS-1]\n")
        head = "id,name,kind,legal_basis,set_by,baseline,baseline_row,baseline_source,term,page,source\n"
        self.write(
            "analysis/mechanisms.csv",
            head + "m1,M one,fund,,Leg,Base.,d:r1,[NEWS:NEWS-1],SSF,t1,[NEWS:NEWS-1]\n"
            "m1,M dup,fund,,Leg,Base.,,[NEWS:NEWS-1],,t1,[NEWS:NEWS-1]\n"
            "m2,M two,fund,,Leg,,d:zz,,NOPE,t2,[NEWS:NEWS-1]\n"
            "m3,M three,fund,,Leg,Base.,,[NEWS:NEWS-404],,t2,[NEWS:NEWS-1]\n"
            "m4,M four,fund,,Leg,Base.,,[NEWS:NEWS-1],,nope,[NEWS:NEWS-1]\n"
            "m5,M five,fund,,Leg,Base.,,uncited,,t1,[NEWS:NEWS-1]\n"
            "m6,M six\n",  # a short row is reported, not a crash
        )
        self.write(
            "analysis/bill_notes.csv",
            "id,mechanisms,school_funding,source\n"
            "2026R1-HB1,m1,yes,[NEWS:NEWS-1]\n2026R1-HB1,,no,[NEWS:NEWS-1]\n"
            "2026R1-HB2,zz,,[NEWS:NEWS-1]\n2025R1-HB1,m1,yes,[NEWS:NEWS-1]\n",
        )
        bills = [
            {"bill": b, "sponsors": {}, "committee_votes": [], "floor_votes": [], "history": []}
            for b in ("HB1", "HB2", "HB3")
        ]
        self.write("analysis/data/bills/2026R1.json", json.dumps({"session": "2026R1", "bills": bills}))
        self.write(
            "analysis/proposals.csv",
            "id,proposal,proposed_by,date,mechanisms,amount,formality,bill,source\n"
            "p1,P,kotek,2026-12,m1;m3,$1,bill,2026R1-HB3,[NEWS:NEWS-1]\np1,P,kotek,2026-12,m1,,budget,,[NEWS:NEWS-1]\n"
            "p2,P,kotek,2026-12,zz,,tweet,b9,[NEWS:NEWS-1]\np3,P,kotek,2026-12,;,,post,,[NEWS:NEWS-1]\n",
        )
        self.write(
            "analysis/positions.csv",
            "actor,date,stance,source,venue,mechanisms,about\n"
            "kotek,2026-11,s,[NEWS:NEWS-1],remarks,m1,p1\nkotek,2026-11,s,[NEWS:NEWS-1],remarks,zz;m1,\n"
            "kotek,2026-11,s,[NEWS:NEWS-1],remarks,,nope\nkotek,2026-11,s,[NEWS:NEWS-1],remarks,m1,2026R1-HB3\n",
        )
        out = self.run_tool("check_citations.py").stdout
        for msg in (
            "mechanisms.csv:3: id 'm1' is empty or used twice",
            "mechanisms.csv:4: no baseline",
            "mechanisms.csv:4: no baseline_source",
            "mechanisms.csv:4: term NOPE isn't in analysis/glossary.csv",
            "mechanisms.csv:4: baseline_row d:zz isn't a row in analysis/data/d.csv",
            "mechanisms.csv:4: no topic lists m2",
            "mechanisms.csv:8: no kind",
            "positions.csv:4: no mechanisms",
            "unknown NEWS id NEWS-404",
            "mechanisms.csv:5: page t2 doesn't list m3 in its `mechanisms:`",
            "mechanisms.csv:6: page nope isn't a topic",
            "mechanisms.csv:6: no topic lists m4",
            "mechanisms.csv:7: baseline_source has no citation tag",
            "t1.md: mechanism ghost isn't in analysis/mechanisms.csv",
            "proposals.csv:3: id 'p1' is empty or used twice",
            "proposals.csv:4: mechanism zz isn't in analysis/mechanisms.csv",
            "proposals.csv:4: formality must be one of",
            "proposals.csv:4: bill b9 isn't in analysis/data/bills/",
            "proposals.csv:5: no mechanisms",
            "bill_notes.csv:3: id '2026R1-HB1' is empty or used twice",
            "bill_notes.csv:4: mechanism zz isn't in analysis/mechanisms.csv",
            "bill_notes.csv:4: school_funding must be yes or no",
            "bill_notes.csv:5: 2025R1-HB1 isn't in analysis/data/bills/",
            "positions.csv:3: mechanism zz isn't in analysis/mechanisms.csv",
            "positions.csv:4: about nope isn't an id in proposals.csv or a bill in analysis/data/bills/",
        ):
            assert msg in out, (msg, out)
        assert "mechanisms.csv:2:" not in out and "positions.csv:2:" not in out and "positions.csv:5:" not in out, out
        assert "bill_notes.csv:2:" not in out and "proposals.csv:2:" not in out, out
        # a header with no rows still needs its columns, and a note has no column for what the Legislature's data says
        self.write("analysis/bill_notes.csv", "id,title,status,source\n")
        out = self.run_tool("check_citations.py").stdout
        assert "analysis/bill_notes.csv: no mechanisms, school_funding column" in out, out
        assert "analysis/bill_notes.csv: drop the title, status column" in out, out

    def test_glossary_topics(self):
        # a term's `topics` (its Read more pages) are topic file names, `;`-separated
        self.write(
            "analysis/topics/t1.md",
            "---\nsummary: >\n  About 4% of students. Most are small.\ndescription: D.\ngroup: How much\n---\n# t1\n\n"
            "## Analysis\n\nText.\n\n## What the sources say\n\n- A fact [SRC:gov/test_page.html].\n\n## Derived figures\n",
        )
        self.write(
            "analysis/glossary.csv",
            "term,full_name,kind,tooltip,definition,source,topics\n"
            "SSF,State School Fund,acronym,t,d,[NEWS:NEWS-1],t1\nCSL,current service level,acronym,t,d,[NEWS:NEWS-1],t1; nope\n"
            "ESF,Education Stability Fund,acronym,t,d,[NEWS:NEWS-1],\n"
            "SSF,State School Fund,acronym,t2,d,[NEWS:NEWS-1],t1\n",
        )
        out = self.run_tool("check_citations.py").stdout
        assert "glossary.csv:5: term SSF is also on line 2" in out, out
        assert "glossary.csv:3: topic nope isn't a topic (analysis/topics/nope.md)" in out, out
        assert "glossary.csv:2:" not in out and "glossary.csv:4:" not in out, out

    def test_glossary_tooltips(self):
        # rule 11: every row has a tooltip, and it doesn't open with the term or full name its title already shows
        self.write(
            "analysis/glossary.csv",
            "term,full_name,kind,tooltip,definition,source\n"
            "SSF,State School Fund,acronym,The main source of state money for schools,d,[NEWS:NEWS-1]\n"
            "ADM,average daily membership,acronym,ADM: the student count,d,[NEWS:NEWS-1]\n"
            'QEM,Quality Education Model,acronym,"quality education model, the estimate",d,[NEWS:NEWS-1]\n'
            "biennium,,term,,d,[NEWS:NEWS-1]\n"
            "kicker,,term,Kicker: a refund,d,[NEWS:NEWS-1]\n"
            "baseline,,label,On this site the point of comparison,d,[NEWS:NEWS-1]\n"
            "Measure 5,Ballot Measure 5 (1990),term,Ballot Measure 5 (1990) cut taxes,d,[NEWS:NEWS-1]\n"
            f"ESF,Education Stability Fund,acronym,{'x' * 128},d,[NEWS:NEWS-1]\n"
            f"OEA,Office of Economic Analysis,acronym,{'x' * 124},d,[NEWS:NEWS-1]\n",
        )
        out = self.run_tool("check_citations.py").stdout
        for n in (3, 4, 6, 8):
            assert f"glossary.csv:{n}: tooltip repeats" in out, out
        assert "glossary.csv:5: no tooltip" in out, out
        # the search snippet is "Education Stability Fund (ESF): " (32) + tooltip + "." in 160: 128 x's is one too many
        assert "glossary.csv:9: tooltip too long" in out and "glossary.csv:10:" not in out, out
        assert "glossary.csv:2:" not in out and "glossary.csv:7:" not in out, out

    def test_glossary(self):
        # rule 11: unknown abbreviations warn; glossary terms, "(XYZ)" and tags don't
        self.write(
            "analysis/glossary.csv",
            "term,full_name,kind,tooltip,definition,source\nSSF,State School Fund,acronym,t,d,[NEWS:NEWS-1]\n",
        )
        self.write(
            "analysis/g.md",
            "The SSF and the QEM and ADMr. Written out: National Center (NCES). PDF.\n`ABC` [SRC:gov/test_page.html]\n"
            'The bill names "Representative WRIGHT".\n',
        )
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and r.stdout.count("glossary.csv") == 2, r.stdout
        assert "QEM isn't in" in r.stdout and "ADMr isn't in" in r.stdout, r.stdout

    def test_topic_parents(self):
        # a part page names its overview page in `parent`; overviews may set an `order` on the topic list
        def topic(name, extra):
            self.write(
                f"analysis/topics/{name}.md",
                f"---\nsummary: >\n  About 4% of students. Most are small.\ndescription: D.\n{extra}---\n# {name}\n\n"
                "## Analysis\n\nText.\n\n## What the sources say\n\n- A fact [SRC:gov/test_page.html].\n\n## Derived figures\n",
            )

        topic("over", "group: How much\norder: 1\n")
        topic("part", "group: How much\nparent: over\n")
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        topic("deep", "group: How much\nparent: part\n")
        topic("lost", "group: How much\nparent: nope\n")
        topic("moved", "group: What it buys\nparent: over\n")
        topic("ordered", "group: How much\nparent: over\norder: 2\n")
        topic("words", "group: How much\norder: first\n")
        topic("listed", "group: How much\nparent:\n  - over\n")
        out = self.run_tool("check_citations.py").stdout
        assert "deep.md: parent part is itself a part page" in out, out
        assert "lost.md: parent nope isn't a topic" in out, out
        assert "moved.md: group What it buys isn't its parent's (How much)" in out, out
        assert "ordered.md: a part page has no `order`" in out, out
        assert "words.md: order first isn't a whole number from 1" in out, out
        assert "listed.md: parent is one topic name" in out, out

    def test_derived_figures(self):
        # derived figures, DER tags, topic sections, the "our sum" rule outside topics/ and the number warning
        self.write(
            "analysis/derived/t.csv",
            "id,value,unit,kind,label,method,inputs,assumptions\n"
            "n,22110,students,derived,Students,sum,data/x.csv,\n"
            "share,3.97,percent,derived,Share,n / state total,data/x.csv,\n"
            "est,256.6,USD millions,est,Money,sum of x * y,data/x.csv,y is an average\n",
        )
        self.write(
            "analysis/topics/ok.md",
            "---\nsummary: >\n  About 4% of students. Most are small.\ndescription: About 4% of students.\ngroup: How much\n---\n# OK topic\n\nIntro.\n\n"
            "## Analysis\n\nAbout 22,100 students, about 4% (our sum [DER:t/n] [DER:t/share]).\n\n"
            "## What the sources say\n\n- The fund is $13 billion\n  [SRC:gov/test_page.html].\n\n"
            "| Bill | Fund |\n|---|---|\n| State | $13 billion [SRC:gov/test_page.html] |\n\n"
            "## Derived figures\n\n| Figure | Value |\n|---|---|\n| Money | about $257M [DER:t/est] |\n",
        )
        self.write(
            "analysis/notes.md",
            "Enrolled about 22,100 students (our sum [DER:t/n]).\n| Money | ~257 | our estimate [DER:t/est] |\n",
        )
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout and "not in the text" not in r.stdout, r.stdout

        self.write(
            "analysis/notes.md",
            "Enrolled about 22,200 students (our sum [DER:t/n]). About $257M of it [DER:t/est].\n"
            "Unknown [DER:t/nope] and [DER:zz/n].\n",
        )
        # front matter shifts the body down 7 lines; reported line numbers stay the file's
        self.write(
            "analysis/topics/bad.md",
            "---\nsummary: >\n  Short [SRC:gov/test_page.html]. Two.\ndescription: Bad.\ntags: Bad\ngroup: Cost\n---\n"
            "# Bad, with a page title far too long to show whole in search results\n\n## Analysis\n\n"
            "No citation needed here.\n\n## What the sources say\n\n- No citation here.\n"
            "- Analysis: inference [SRC:gov/test_page.html].\n- It is $14 billion [SRC:gov/test_page.html].\n\n"
            "## Derived figures\n",
        )
        # the old order (sources first) is now an error
        self.write("analysis/topics/order.md", "# O\n\n## What the sources say\n\n## Derived figures\n\n## Analysis\n")
        self.write(
            "analysis/derived/u.csv", "id,value,unit,kind,label,method,inputs,assumptions\nx,abc,USD,guess,X,m,i,\n"
        )
        self.write("analysis/derived/v.csv", "id,value\nx,1\n")
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 17, out
        assert "notes.md:1: [DER:t/n] is 22110 students; no number" in out, out  # 22,200 is not 22110 rounded
        assert 'notes.md:1: [DER:t/est] needs "our sum" or "our estimate"' in out, out
        assert "unknown derived figure t/nope" in out and "unknown derived figure zz/n" in out, out
        assert "order.md: no `summary` in front matter" in out and "front matter key tags isn't used" in out
        assert "order.md: no `description` in front matter" in out and "bad.md: page title is 67 characters" in out, out
        assert "bad.md: the summary carries no citations" in out, out
        assert "order.md: no `group` in front matter" in out and "bad.md: group Cost isn't one of" in out, out
        assert 'bad.md:16: line under "What the sources say" has no source citation' in out, out
        assert 'bad.md:17: "Analysis:" under' in out and "order.md: needs exactly these sections" in out, out
        assert "u.csv:2: kind must be derived or est" in out and "u.csv:2: value 'abc' is not a number" in out, out
        assert "v.csv: columns must be" in out, out
        assert "warn  analysis/topics/bad.md:18: 14 is not in the text" in out, out

    def test_video_citation(self):
        self.write("sources/legislature/video/h.mp4", "x")
        self.write("sources/legislature/video/h.mp4.txt", "# Machine transcript, verify quotes\n1:02:05 Bold.\n")
        self.write("analysis/v.md", "Bold [VID:legislature/video/h@1:02:05], gone [VID:x/nope@0:01]\n")
        r = self.run_tool("check_citations.py")
        assert r.stdout.count("ERROR") == 1 and "unknown video x/nope" in r.stdout, r.stdout

    def test_timeline_rows(self):
        # rows in date order, each with a type from the list; a minor row ends its event with "(minor: <reason>)"
        # (adr/20261218-1246-olis-calendar-action.md, adr/20261219-0110-timeline-event-types.md)
        ok = "| Date | Type | Event | Source |\n|---|---|---|---|\n| 2027-01-19 | Key dates | A [SRC:gov/test_page.html] | x |\n"
        self.write(
            "analysis/timeline.md",
            ok
            + "| 2027-02-01 | Public meeting | B (minor: no K-12 funding item) | [SRC:gov/test_page.html] |\n"
            + "| 2027-03 | Money | Month-only row | [SRC:gov/test_page.html] |\n"
            + "| 2027-03-02 | Statements | C | [SRC:gov/test_page.html] |\n",
        )
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0, r.stdout
        self.write(
            "analysis/timeline.md",
            ok + "| 2027-01-02 | Districts | Early (minor: no item) | [SRC:gov/test_page.html] |\n"
            "| 2027-02-01 | Money | B (minor) | [SRC:gov/test_page.html] |\n"
            "| 2027-02-02 | Rules for schools | (minor: first) C | [SRC:gov/test_page.html] |\n"
            "| 2027-02-03 | Hearing | D | [SRC:gov/test_page.html] |\n",
        )
        r = self.run_tool("check_citations.py")
        assert r.stdout.count("ERROR") == 4 and "before the row above" in r.stdout, r.stdout
        assert "type Hearing isn't one of" in r.stdout, r.stdout

    def test_visuals(self):
        # bars point to data rows by id or to derived rows; every note, box and arrow is cited or open
        self.write(
            "analysis/data/h.csv",
            "id,biennium,amount_billion,source\na,2025-27,11.36,[SRC:gov/test_page.html]\n"
            "b,2027-29,,[SRC:gov/test_page.html]\n",
        )
        self.write(
            "analysis/derived/z.csv",
            "id,value,unit,kind,label,method,inputs,assumptions\nn,12.5,USD billions,derived,N,a + 1,data/h.csv,\n",
        )
        bars = {
            "id": "ok-bars",
            "kind": "bars",
            "title": "T",
            "description": "D",
            "column": "amount_billion",
            "unit": "billion",
            "notes": ["Adopted [SRC:gov/test_page.html]."],
            "bars": [
                {"ref": "data/h/a", "label": "2025-27", "group": "Adopted"},
                {"ref": "derived/z/n", "label": "Ours", "group": "Our sum"},
            ],
        }
        flow = {
            "id": "ok-flow",
            "kind": "flow",
            "title": "T",
            "description": "D",
            "columns": 2,
            "rows": [
                {
                    "groups": [
                        {"name": "R", "span": 1, "boxes": [{"id": "a", "label": "A", "cite": "[NEWS:NEWS-1]"}]},
                        {"name": "Q", "span": 1, "boxes": [{"id": "b", "label": "B", "open": "no source yet"}]},
                    ]
                },
                {
                    "groups": [
                        {
                            "name": "S",
                            "span": 2,
                            "boxes": [
                                {
                                    "id": "c",
                                    "label": "C",
                                    "cite": "[SRC:gov/test_page.html]",
                                    "stop": {"label": "Stops", "cite": "[SRC:gov/test_page.html]"},
                                }
                            ],
                        }
                    ]
                },
            ],
            "arrows": [
                {"from": "a", "to": "c", "label": "x", "cite": "[NEWS:NEWS-1]"},
                {"from": "b", "to": "c", "label": "y", "open": "not yet confirmed"},
            ],
        }
        visual = lambda v, name=None: self.write(f"analysis/visuals/{name or v['id']}.json", json.dumps(v))
        visual(bars)
        visual(flow)
        self.write("analysis/m.md", "<!-- site: visual ok-bars -->\n")
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        bad_bars = [
            {"ref": "data/h/b", "label": "L", "group": "G"},
            {"ref": "data/h/zz", "label": "L"},
            {"ref": "derived/z/q", "label": "L", "group": "G"},
        ]
        visual(dict(bars, id="bad", notes=["No citation."], bars=bad_bars))
        bad_arrows = [
            {"from": "a", "to": "nope", "label": "x", "cite": "[NEWS:NEWS-9]"},
            {"from": "a", "to": "c", "label": "y"},
        ]
        visual(dict(flow, id="bad-flow", arrows=bad_arrows))
        stopless = json.loads(json.dumps(flow))
        stopless["rows"][1]["groups"][0]["boxes"][0]["stop"] = {"label": "Ends"}
        visual(dict(stopless, id="bad-stop"))
        unlabelled = json.loads(json.dumps(flow))
        unlabelled["rows"][1]["groups"][0]["boxes"][0]["stop"] = "Ends"
        visual(dict(unlabelled, id="string-stop"))
        iconless = json.loads(json.dumps(flow))
        iconless["rows"][1]["groups"][0]["boxes"][0]["icon"] = "gavel"
        visual(dict(iconless, id="bad-icon-flow"))
        visual(
            dict(
                flow,
                id="long-tag",
                arrows=[dict(flow["arrows"][0], tag="if it passed without any change")] + flow["arrows"][1:],
            )
        )
        side_tag = [*flow["arrows"], {"from": "a", "to": "b", "label": "z", "cite": "[NEWS:NEWS-1]", "tag": "if so"}]
        visual(dict(flow, id="side-tag", arrows=side_tag))
        visual(dict(flow, kind="pie"), "renamed")
        visual(dict(flow, id="wide", columns=1))
        self.write("analysis/data/h.csv", "a,2029-31,13,[SRC:gov/test_page.html]\n", mode="a")
        self.write("analysis/m.md", "<!-- site: visual gone -->\n", mode="a")
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 18, out
        assert "side-tag.json: arrow a -> b: a tag goes only on an arrow into another row" in out, out
        assert "side-tag.json: arrow a -> b: a tag goes only on an arrow into another row" in out, out
        assert "long-tag.json: arrow " in out and "a tag is text of 20 characters at most" in out, out
        assert "bad-icon-flow.json: box " in out and "icon 'gavel' isn't in site-11ty/src/_includes/icons.js" in out, (
            out
        )
        assert "string-stop.json: a box's stop must be an object with a label" in out, out
        assert "bad-stop.json: stop 'Ends' has no citation" in out, out
        assert "wide.json: row 1's groups span more than 1 columns" in out and "wide.json: row 2's" in out, out
        assert "h.csv:4: id 'a' is empty or used twice" in out and "m.md:2: no visual gone" in out, out
        assert "bad.json: note has no citation" in out and "bar 'data/h/b' doesn't point to a row with a number" in out
        assert "bar 'data/h/zz'" in out and "bar data/h/zz needs a label and a group" in out, out
        assert "bar 'derived/z/q'" in out, out
        assert "bad-flow.json: arrow a -> nope: no box nope" in out and "unknown NEWS id NEWS-9" in out, out
        assert "bad-flow.json: arrow 'y' has no citation" in out and "renamed.json: id must be 'renamed'" in out, out

    def test_visual_title_length(self):
        # a chart title may be 120 characters; a longer one warns and doesn't fail
        self.write("analysis/data/h.csv", "id,amount,source\na,11.36,[SRC:gov/test_page.html]\n")
        bars = {"kind": "bars", "description": "D", "column": "amount", "unit": "billion"}
        bars["bars"] = [{"ref": "data/h/a", "label": "2025-27", "group": "Adopted"}]
        for name, n in (("fits", 120), ("long", 121)):
            self.write(f"analysis/visuals/{name}.json", json.dumps({"id": name, "title": "t" * n, **bars}))
        out = self.run_tool("check_citations.py")
        assert out.returncode == 0, out.stdout
        assert "visuals/long.json: title is 121 characters, past 120" in out.stdout, out.stdout
        assert "visuals/fits.json" not in out.stdout, out.stdout

    def test_visual_sankey(self):
        # a sankey: nodes in columns, links from a column to a later one, each a row; a middle node's ins match its outs
        self.write(
            "analysis/data/h.csv",
            "id,amount_million,source\na,10.0,[SRC:gov/test_page.html]\nb,5.0,[SRC:gov/test_page.html]\n"
            "c,15.1,[SRC:gov/test_page.html]\nd,20.0,[SRC:gov/test_page.html]\n",
        )
        ok = {
            "id": "ok-sankey",
            "kind": "sankey",
            "title": "T",
            "description": "D",
            "column": "amount_million",
            "unit": "$M",
            "nodes": [
                {"id": "a", "label": "A", "col": 0},
                {"id": "b", "label": "B", "col": 0},
                {"id": "m", "label": "M", "col": 1},
                {"id": "z", "label": "Z", "col": 2},
            ],
            "links": [
                {"from": "a", "to": "m", "ref": "data/h/a"},
                {"from": "b", "to": "m", "ref": "data/h/b"},
                {"from": "m", "to": "z", "ref": "data/h/c"},
            ],
            "notes": ["N [SRC:gov/test_page.html]."],
        }
        visual = lambda v: self.write(f"analysis/visuals/{v['id']}.json", json.dumps(v))
        visual(ok)
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        bad = dict(
            ok,
            id="bad-sankey",
            nodes=ok["nodes"] + [{"id": "y", "label": "Y 2", "col": 2, "stream": "nope"}],
            streams=[{"id": "s", "label": "S"}, {"id": "t"}],
            links=[
                {"from": "a", "to": "m", "ref": "data/h/a"},
                {"from": "b", "to": "m", "ref": "data/h/b"},
                {"from": "m", "to": "z", "ref": "data/h/d"},
                {"from": "z", "to": "a", "ref": "data/h/a"},
                {"from": "m", "to": "q", "ref": "data/h/zz"},
            ],
        )
        visual(bad)
        visual({k: x for k, x in dict(ok, id="no-unit").items() if k != "unit"})
        visual({k: x for k, x in dict(ok, id="no-links").items() if k != "links"})
        out = self.run_tool("check_citations.py").stdout
        assert out.count("ERROR") == 14, out
        assert "bad-sankey.json: sankey streams need an id and a label each, at most five" in out, out
        assert "bad-sankey.json: node y: stream 'nope' isn't in `streams`" in out, out
        assert "bad-sankey.json: node 'Y 2': a label types a number" in out, out
        assert "bad-sankey.json: link z -> a: a link goes to a later column" in out, out
        assert "bad-sankey.json: link m -> q: no node q" in out, out
        assert "bad-sankey.json: link 'data/h/zz' doesn't point to a row with a number" in out, out
        assert "bad-sankey.json: node m: in 15.0 but out 20.0" in out, out
        assert "bad-sankey.json: node y has no links" in out, out
        assert "no-unit.json: a sankey needs a column and the unit $M" in out, out
        assert "no-links.json: a sankey needs nodes and links" in out and "no-links.json: node z has no links" in out, (
            out
        )

    def test_visual_strip(self):
        # a strip: one dot per row of a district file, each with a derived row for its value, and one for the state
        page = "[SRC:gov/test_page.html]"
        self.write("analysis/data/d.csv", f"id,district,county,students,source\n1,A,X,10,{page}\n2,B,Y,5.5,{page}\n")
        self.write("analysis/data/e.csv", f"id,district,county,students,source\n1,A,,10,{page}\n9,B,Y,few,{page}\n")
        head = "id,value,unit,kind,label,method,inputs,assumptions\n"
        rows = [f"{i},{n},$,derived,L,m,data/d.csv,\n" for i, n in (("per", 7), ("per_1", 5), ("per_2", 9))]
        self.write("analysis/derived/z.csv", head + "".join(rows))
        ok = {
            "id": "ok-strip",
            "kind": "strip",
            "title": "T",
            "description": "D",
            "unit": "$",
            "districts": "d",
            "size": "students",
            "size_label": "Students",
            "value": "derived/z/per",
            "value_label": "Money per student",
            "notes": [f"N {page}."],
        }
        visual = lambda v: self.write(f"analysis/visuals/{v['id']}.json", json.dumps(v))
        visual(ok)
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        visual(dict(ok, id="bad-rows", districts="e"))
        visual(dict(ok, id="no-file", districts="nope"))
        visual(dict(ok, id="no-label", size_label="", unit="%"))
        out = self.run_tool("check_citations.py").stdout
        assert "bad-rows.json: district 1 needs a district and a county name" in out, out
        assert "bad-rows.json: district 'data/e/9' doesn't point to a row with a number in it" in out, out
        assert "bad-rows.json: district value 'derived/z/per_9' doesn't point to a row with a number in it" in out, out
        assert "no-file.json: analysis/data/nope.csv has no district rows" in out, out
        assert "no-label.json: a strip needs `size_label`" in out, out
        assert "no-label.json: a strip needs the unit $" in out, out
        assert out.count("ERROR") == 6, out
        for bad in ("bad-rows", "no-file", "no-label"):
            os.remove(os.path.join(self.root, f"analysis/visuals/{bad}.json"))
        self.write("analysis/derived/z.csv", head + rows[0] + rows[1].replace(",$,", ",%,") + rows[2])
        out = self.run_tool("check_citations.py").stdout
        assert out.count("ERROR") == 1 and "ok-strip.json: derived/z/per_1 isn't in $" in out, out

    def test_conditions_visuals(self):
        # a conditions visual: all/any groups of cited boxes, optional items and seats, a result; no digits in labels
        self.write("site-11ty/src/_includes/icons.js", "const I = {\n  capitol: '<path/>',\n};\n")
        self.write("analysis/data/leg.csv", "id,chamber,members,source\nh,House,60,[SRC:gov/test_page.html]\n")
        self.write(
            "analysis/derived/z.csv",
            "id,value,unit,kind,label,method,inputs,assumptions\n"
            "need,36,seats,derived,N,ceil,data/leg.csv,\nfrac,3.5,seats,derived,F,x,data/leg.csv,\n"
            "big,61,seats,derived,B,x,data/leg.csv,\nneg,-1,seats,derived,M,x,data/leg.csv,\n",
        )
        cite = "[SRC:gov/test_page.html]"
        ok = {
            "id": "ok-cond",
            "kind": "conditions",
            "title": "T",
            "description": "D",
            "groups": [
                {
                    "mode": "all",
                    "boxes": [
                        {"label": "A", "cite": cite, "seats": {"total": "data/leg/h", "needed": "derived/z/need"}}
                    ],
                },
                {
                    "mode": "any",
                    "boxes": [
                        {
                            "label": "B",
                            "cite": cite,
                            "items": [{"label": "Bee", "cite": cite}, {"label": "Bye", "open": "why"}],
                        },
                        {"label": "C", "cite": cite},
                    ],
                },
            ],
            "result": {"label": "R", "cite": cite},
        }
        visual = lambda v: self.write(f"analysis/visuals/{v['id']}.json", json.dumps(v))
        visual(ok)
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        box = lambda **k: {"label": "X", "cite": cite, **k}
        group = lambda mode, *boxes: {"mode": mode, "boxes": list(boxes)}
        bad = {
            "bad-mode": [group("some", box())],
            "bad-any": [group("any", box())],
            "bad-items": [group("all", box(items=[{"label": "I", "cite": cite}]))],
            "bad-nested": [group("all", box(items=[{"label": "I", "cite": cite, "items": [], "seats": {}}] * 2))],
            "bad-cite": [group("all", {"label": "X"})],
            "bad-digit": [group("all", box(label="Three percent (3%)"))],
            "bad-seats": [group("all", box(seats={"total": "data/leg/h", "needed": "derived/z/big"}))],
            "bad-whole": [group("all", box(seats={"total": "data/leg/h", "needed": "derived/z/frac"}))],
            "bad-icon": [group("all", box(icon="gavel"))],
            "bad-note": [group("all", box(note={"label": "N"}))],
            "bad-neg": [group("all", box(seats={"total": "data/leg/h", "needed": "derived/z/neg"}))],
            "bad-ref": [group("all", box(seats={"total": "data/leg/nope", "needed": "derived/z/need"}))],
            "bad-total": [group("all", box(seats={"total": "derived/z/need", "needed": "derived/z/need"}))],
        }
        for name, groups in bad.items():
            visual(dict(ok, id=name, groups=groups))
        visual(dict(ok, id="bad-result", result={"label": "R"}))
        visual(dict(ok, id="bad-none", groups=[]))
        visual(dict(ok, id="bad-notes", notes=["N [SRC:x]"]))
        out = self.run_tool("check_citations.py").stdout
        for want in (
            "bad-mode.json: group 1: mode must be all or any",
            "bad-any.json: group 1: an any group needs at least 2 boxes",
            "bad-items.json: box 'X': items need at least 2 entries",
            "bad-nested.json: item 'I': items hold only a label and a cite or open",
            "bad-cite.json: box 'X' has no citation",
            "bad-digit.json: box 'Three percent (3%)': a label types a number",
            "bad-seats.json: box 'X': seats needed (61) is more than total (60)",
            "bad-whole.json: box 'X': seats must be whole numbers",
            "bad-icon.json: box 'X': icon 'gavel' isn't in site-11ty/src/_includes/icons.js",
            "bad-note.json: note 'N' has no citation",
            "bad-neg.json: box 'X': seats can't be negative or a total of zero",
            "bad-ref.json: seats total 'data/leg/nope' doesn't point to a row with a number",
            "bad-total.json: box 'X': seats total must be a data/ row with a chamber",
            "bad-notes.json: a conditions visual has no notes",
            "bad-result.json: result 'R' has no citation",
            "bad-none.json: a conditions visual needs groups",
        ):
            assert want in out, (want, out)

    def test_guides(self):
        # a guide's topics list is its steps' order; each topic is linked in the body, first links in that order;
        # a marker is an error; a step figure missing from its topic warns; other files keep no front matter
        topic = "---\nsummary: >\n  S. T.\ndescription: >\n  D.\ngroup: What it buys\n---\n# {}\n\n## Analysis\n\nA.\n\n## What the sources say\n\n- F costs $5 million [SRC:gov/test_page.html]\n\n## Derived figures\n\nNone.\n"
        self.write("analysis/topics/a.md", topic.format("A"))
        self.write("analysis/topics/b.md", topic.format("B"))
        head = "---\nsummary: >\n  S. T.\ndescription: >\n  D.\nmenu: M.\ntopics:\n  - a\n  - b\n---\n# G\n\n"
        good = (
            head + "## One\n\nCosts $5 million [SRC:gov/test_page.html]; see [A](topics/a.md#x).\n\n"
            "## Two\n\nSee [B](topics/b.md) [SRC:gov/test_page.html].\n"
        )
        self.write("analysis/guides/g.md", good)
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and not [x for x in r.stdout.splitlines() if "isn't on topics" in x], r.stdout
        # a figure not on the topic page warns (tags and link targets are ignored); it doesn't fail
        self.write("analysis/guides/g.md", good.replace("Costs $5 million", "Costs $7 million and 12%"))
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 0 and out.count("isn't on topics/a.md") == 2, out
        assert 'step "One": $7 million isn\'t on topics/a.md' in out and "12% isn't on topics/a.md" in out, out
        # whole figures only: "$50" and "13%" on the page don't cover "$5" and "3%"; a figure wrapped across lines matches
        self.write("analysis/topics/a.md", topic.format("A").replace("$5 million", "$5\nmillion, $50 and 13%"))
        self.write("analysis/guides/g.md", good.replace("Costs $5 million", "Costs $5 million, $5 and 3%"))
        out = self.run_tool("check_citations.py").stdout
        assert out.count("isn't on topics/a.md") == 2 and "$5 isn't" in out and "3% isn't" in out, out
        self.write("analysis/topics/a.md", topic.format("A"))
        # a marker is an error anywhere; an unlinked topic; links out of order; an unknown topic
        self.write("analysis/guides/g.md", good + "\n<!-- site: summary a -->\n")
        self.write("analysis/x.md", "---\nk: v\n---\n# X\n\n<!-- site: summary a -->\n")
        self.write("analysis/guides/h.md", head.replace("  - b", "  - b\n  - c") + "## One\n\nSee [A](topics/a.md).\n")
        self.write(
            "analysis/guides/i.md",
            head + "## One\n\nSee [B](topics/b.md).\n\n## Two\n\nSee [A](topics/a.md).\n",
        )
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 7, out
        assert "g.md: guides write their own step text" in out and "x.md: guides write their own step text" in out, out
        assert "x.md: only topic files" in out and "h.md: no topic c" in out, out
        assert "h.md: topic b is listed in `topics` but the body doesn't link topics/b.md" in out, out
        assert "h.md: topic c is listed" in out and "i.md: the first links to topics must come in the order" in out, out
        # the header menu's line is required
        for name in ("h.md", "i.md"):
            self.write(f"analysis/guides/{name}", good)
        self.write("analysis/x.md", "X\n")
        self.write("analysis/guides/g.md", good.replace("menu: M.\n", ""))
        out = self.run_tool("check_citations.py").stdout
        assert out.count("ERROR") == 1 and "g.md" in out and "menu" in out, out
        self.write("analysis/guides/g.md", good.replace("menu: M.", "menu: M [SRC:gov/test_page.html]."))
        out = self.run_tool("check_citations.py").stdout
        assert out.count("ERROR") == 1 and "g.md: the menu carries no citations" in out, out
        # topics as a plain value, a topic listed twice, a list where text goes
        self.write("analysis/x.md", "X\n")
        self.write("analysis/guides/g.md", head.replace("topics:\n  - a\n  - b", "topics: a") + "## One\n")
        self.write(
            "analysis/guides/h.md",
            head.replace("  - b", "  - a").replace("description: >\n  D.", "description:\n  - D.")
            + "## One\n\n[A](topics/a.md)\n",
        )
        self.write("analysis/guides/i.md", good)
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 3, out
        assert "g.md: `topics` is a list" in out and "h.md: `topics` ['a', 'a'] lists a topic twice" in out, out
        assert "h.md: the description is text" in out, out

    def test_guide_changed_topic_warning(self):
        # --pr: a PR that changes a listed topic and not its guide warns, naming the step; warnings don't fail the run
        topic = "---\nsummary: >\n  S. T.\ndescription: >\n  D.\ngroup: What it buys\n---\n# A\n\n## Analysis\n\nA.\n\n## What the sources say\n\n- F [SRC:gov/test_page.html]\n\n## Derived figures\n\nNone.\n"
        self.write("analysis/topics/a.md", topic)
        self.write(
            "analysis/guides/g.md",
            "---\nsummary: >\n  S. T.\ndescription: >\n  D.\nmenu: M.\ntopics:\n  - a\n---\n# G\n\n## One {#one}\n\nSee [A](topics/a.md) [SRC:gov/test_page.html].\n",
        )
        self.write("analysis/a.md", "x [SRC:gov/test_page.html]\n")
        self.write("analysis/updates.csv", "date,text,page,pr,kind\n2026-11-21,Ok,a.md,5,research\n")
        git = ["git", "-C", self.root, "-c", "user.email=t@t", "-c", "user.name=t"]
        subprocess.run(git + ["init", "-q", "-b", "main"], check=True)
        subprocess.run(git + ["add", "-A"], check=True)
        subprocess.run(git + ["commit", "-qm", "base"], check=True)
        subprocess.run(git + ["checkout", "-qb", "pr"], check=True)
        self.write("analysis/topics/a.md", "- G [SRC:gov/test_page.html]\n", mode="a")
        self.write("analysis/updates.csv", "2026-11-22,More,a.md,7,correction\n", mode="a")
        subprocess.run(git + ["commit", "-qam", "topic"], check=True)
        r = self.run_tool("check_citations.py", "--pr", "7", "--base", "main")
        want = (
            'guide analysis/guides/g.md step "One" is built from topics/a.md, which this PR changes; re-read the step'
        )
        assert r.returncode == 0 and want in r.stdout, r.stdout
        assert want not in self.run_tool("check_citations.py").stdout  # only with --pr
        self.write("analysis/guides/g.md", "More.\n", mode="a")
        subprocess.run(git + ["commit", "-qam", "guide"], check=True)
        r = self.run_tool("check_citations.py", "--pr", "7", "--base", "main")
        assert r.returncode == 0 and want not in r.stdout, r.stdout

    def topic_page(self, name, analysis, extra="", sources="- A fact [SRC:gov/test_page.html].\n"):
        self.write(
            f"analysis/topics/{name}.md",
            f"---\nsummary: >\n  About 4% of students. Most are small.\ndescription: D.\ngroup: How much\n{extra}---\n"
            f"# {name}\n\n## Analysis\n\n{analysis}\n\n## What the sources say\n\n{sources}\n## Derived figures\n",
        )

    def test_page_length(self):
        # STYLE.md "Length": an overview section past 600 words warns (trim, then split only a lasting section),
        # a page past 1,300 warns (trim);
        # tags, comments and link targets aren't words; "(below)" pointers warn
        words = lambda n: " ".join(["word"] * n)
        tags = " [SRC:gov/test_page.html]" * 50 + " <!-- " + words(900) + " -->"
        self.topic_page(
            "over", f"{words(100)}\n\n### Big part\n\n{words(610)}{tags}\n\n### Small\n\n{words(50)}", "order: 1\n"
        )
        self.topic_page("total", "\n\n".join(f"### Part {i}\n\n{words(280)}" for i in range(5)))
        self.topic_page("part", f"{words(700)}\n\n### Rest\n\n{words(650)}", "parent: over\n")
        self.topic_page("fine", f"[{words(5)}](topics/over.md){tags}\n\n{words(590)} (sources below).")
        out = self.run_tool("check_citations.py").stdout
        assert 'over.md: section "Big part" has 610 words' in out and "split it only if" in out, out
        assert "over.md: Our analysis has" not in out, out
        assert (
            "total.md: Our analysis has 1,400 words" in out and "move a lasting section to a part page only if" in out
        ), out
        assert 'part.md: section "Rest"' not in out and "part.md: Our analysis has 1,350 words" in out, out
        assert "fine.md:" in out and "(sources below)" in out, out
        assert not any("fine.md" in x and "words" in x for x in out.splitlines()), out
        out = self.run_tool("check_citations.py", "--lengths").stdout
        assert "over.md 760 610 " in out and "part.md 1350 700 " in out, out

    def test_positions_heading_warns(self):
        # STYLE.md "Positions": no section of positions anywhere on a topic page; the generated card lists them
        self.topic_page(
            "a",
            "Text.\n\n### Positions on record\n\n- K said no.",
            sources="#### Stances, 2026\n\n- F [SRC:gov/test_page.html].\n",
        )
        self.topic_page(
            "b", "Text on the funding position of the state.\n\n### What the fund holds\n\n- **Balance.** B."
        )
        self.topic_page("c", "Text.\n\n- **Proposals.** P asked for $1.")
        out = self.run_tool("check_citations.py").stdout
        assert 'a.md:13: heading "Positions on record"' in out, out
        assert 'a.md:19: heading "Stances, 2026"' in out, out
        assert 'c.md:13: bullet "Proposals."' in out, out
        assert not re.search(r"b\.md:\d+: (heading|bullet)", out), out

    def test_pr_keeps_citations(self):
        # --kept: a citation that leaves every topic page fails; moving it to another page passes
        self.topic_page("a", "Text [NEWS:NEWS-1].", sources="- A fact [NEWS:NEWS-1].\n")
        git = ["git", "-C", self.root, "-c", "user.email=t@t", "-c", "user.name=t"]
        subprocess.run(git + ["init", "-q", "-b", "main"], check=True)
        subprocess.run(git + ["add", "-A"], check=True)
        subprocess.run(git + ["commit", "-qm", "base"], check=True)
        subprocess.run(git + ["checkout", "-qb", "pr"], check=True)
        self.topic_page("a", "Text.")
        self.topic_page("b", "Text [NEWS:NEWS-1].", sources="- A fact [NEWS:NEWS-1].\n")
        subprocess.run(git + ["add", "-A"], check=True)
        subprocess.run(git + ["commit", "-qm", "move"], check=True)
        r = self.run_tool("check_citations.py", "--kept", "--base", "main")
        assert "drops" not in r.stdout, r.stdout
        os.remove(os.path.join(self.root, "analysis/topics/b.md"))
        subprocess.run(git + ["commit", "-qam", "cut"], check=True)
        r = self.run_tool("check_citations.py", "--kept", "--base", "main")
        assert r.returncode == 1 and "[NEWS:NEWS-1]" in r.stdout and "drops" in r.stdout, r.stdout

    def test_summary_length_errors(self):
        # STYLE.md "In short": two or three sentences, at most 25 words each, 40 in all; abbreviations don't split
        topic = "---\nsummary: >\n  {}\ndescription: >\n  D.\ngroup: What it buys\n---\n# T\n\n## Analysis\n\nA.\n\n## What the sources say\n\n- F [SRC:gov/test_page.html]\n\n## Derived figures\n\nNone.\n"
        good = (
            "The Education Stability Fund is one of Oregon's two savings accounts, with about $1.3 billion. "
            "Lawmakers can spend its balance only with a three-fifths vote plus an economic trigger, a downturn "
            "condition in the constitution, or a governor's emergency."
        )
        words = lambda n: " ".join(["word"] * n)
        cases = {
            "good": (good, ""),
            "gov": ("Gov. Tina Kotek signed it. The fund holds money.", ""),
            "one": ("The fund holds money.", "has 1 sentences"),
            "long": (f"Short one. A {words(29)}.", "has 30 words"),
            "total": (f"A {words(14)}. B {words(14)}. C {words(14)}.", "has 45 words"),
        }
        for name, (summary, _) in cases.items():
            self.write(f"analysis/topics/{name}.md", topic.format(summary))
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and "3 errors" in out, out
        for name, (_, warn) in cases.items():
            lines = [x for x in out.splitlines() if f"{name}.md" in x and "summary" in x]
            assert bool(lines) == bool(warn) and all(warn in x for x in lines[:1]), (name, lines)
        assert 'summary sentence "A word word word word …"' in out, out
        assert not any("gov.md" in x and "summary" in x for x in out.splitlines()), out

    def test_visual_bars(self):
        # styles, a stacked bar's parts, cited bar notes and chart notes, {ref} text filled from rows; no panels, lines or
        # annotations (adr/20261202-2144-simpler-bar-charts.md)
        self.write(
            "analysis/data/h.csv",
            "id,amount_billion,source\nt,1.5,[SRC:gov/test_page.html]\np1,1.2,[SRC:gov/test_page.html]\n"
            "p2,0.3,[SRC:gov/test_page.html]\nlow,1.0,[SRC:gov/test_page.html]\ns80,80,[SRC:gov/test_page.html]\n",
        )
        self.write(
            "analysis/topics/t.md",
            "---\nsummary: >\n  T. U.\ndescription: T.\ngroup: How much\n---\n# T\n\n## Analysis\n\n### Whether grants fill the $1.2 billion\n\n"
            "Below.\n\n## What the sources say\n\n- Said [SRC:gov/test_page.html].\n\n## Derived figures\n\nNone.\n",
        )
        ok = {
            "id": "ok",
            "kind": "bars",
            "title": "T",
            "description": "D",
            "column": "amount_billion",
            "unit": "billion",
            "notes": ["Counts {data/h/p2} more [SRC:gov/test_page.html]."],
            "bars": [
                {"ref": "data/h/p1", "label": "A, adopted", "group": "G", "style": "proposed"},
                {
                    "ref": "data/h/t",
                    "label": "B, estimate",
                    "group": "G",
                    "style": "broad",
                    "note": "Noted [SRC:gov/test_page.html]; see [why](topics/t.md#whether-grants-fill-the-12-billion).",
                    "parts": [
                        {"ref": "data/h/p1", "label": "P1", "style": "estimate", "share": "data/h/s80"},  # 1.2 / 1.5
                        {"ref": "data/h/p2", "label": "P2", "style": "added"},
                    ],
                },
                {  # no ref: the bar is the sum of its parts, so nothing to add up
                    "label": "C, stacked",
                    "group": "G",
                    "parts": [
                        {"ref": "data/h/p1", "label": "P1", "style": "part-1"},
                        {"ref": "data/h/low", "label": "L", "style": "part-4"},
                    ],
                },
            ],
        }
        visual = lambda v: self.write(f"analysis/visuals/{v['id']}.json", json.dumps(v))
        visual(ok)
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        bad_bars = [
            {"ref": "data/h/p1", "label": "A", "group": "G", "style": "dotted", "line": "x"},
            {
                "ref": "data/h/t",
                "label": "B",
                "group": "G",
                "note": "Uncited, with [a](topics/t.md#nope) and [b](data/h.md).",
                "annotation": "{data/h/p2} more",
                "parts": [{"ref": "data/h/low", "label": "L", "share": "data/h/s80"}, {"ref": "data/h/p2"}],
            },
            {"label": "C", "group": "G"},
            {"label": "D", "group": "G", "parts": [{"ref": "data/h/p1", "label": "P", "share": "data/h/s80"}]},
        ]
        bad = dict(
            ok, id="bad", bars=bad_bars, notes=["Has {data/h/gone} and {derived/t/x:unit} [SRC:gov/test_page.html]."]
        )
        visual(dict(bad, panels=[]))
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 14, out
        assert "bad.json: bar charts have no panels; put the bars in `bars`" in out, out
        assert "bar data/h/p1: no `line`" in out and "bar data/h/t: no `annotation`" in out, out
        assert "links to topics/t.md#nope; that file has no heading with that id" in out, out
        assert "links to data/h.md; a visual links to a topics/ or people/ file" in out, out
        assert "text ref 'data/h/gone' doesn't point to a row" in out, out
        assert (
            "bar data/h/p1: style must be one of budgeted, proposed, estimate, broad, added, part-1, part-2, part-3, part-4"
            in out
        ), out
        assert "a bar with no `ref` needs `parts`" in out, out
        assert "derived rows only have `value`; drop the `:column`" in out, out
        assert "bar data/h/t: its parts add up to 1.3, not 1.5" in out, out  # 1.0 + 0.3, off by 0.2
        assert "data/h/low: share 80% isn't its value over the total" in out, out  # 1.0 / 1.5 is 66.7%
        assert "data/h/p1: a share needs the pie's `total` or the bar's `ref`" in out, out
        assert "bar data/h/t: every part needs a label" in out and "bar data/h/t note has no citation" in out, out
        # the label sits on the bar when no bar is stacked, and that layout draws three styles (adr/20261226-0142-labels-on-the-bars.md)
        visual(dict(ok, id="bad", bars=[dict(ok["bars"][0], style="broad"), dict(ok["bars"][0], style="estimate")]))
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1 and r.stdout.count("ERROR") == 1, r.stdout
        assert "bar data/h/p1: style 'broad' is only for a chart with a stacked bar" in r.stdout, r.stdout

    def test_visual_bar_own_column(self):
        # a bar's own `column` is read instead of the visual's; the visual needs none if every bar names one
        self.write("analysis/data/y.csv", "id,a,b,source\nr,1,2,[SRC:gov/test_page.html]\n")
        bar = lambda col: {"ref": "data/y/r", "label": "L", "group": "G", "column": col}
        visual = lambda bars, **kw: self.write(
            "analysis/visuals/own.json",
            json.dumps(dict(id="own", kind="bars", title="T", description="D", unit="$", bars=bars, **kw)),
        )
        visual([bar("a"), bar("b")])
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        visual([bar("a")], notes=["{data/y/r:b} [SRC:gov/test_page.html]"])  # a text ref may name a column
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0, r.stdout
        visual([bar("a")], notes=["{data/y/r:zz} [SRC:gov/test_page.html]"])
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1 and "text ref 'data/y/r'" in r.stdout, r.stdout
        visual([bar("a"), bar("nope")])
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1 and "doesn't point to a row with a number" in r.stdout, r.stdout
        visual([bar("a"), {"ref": "data/y/r", "label": "L", "group": "G"}])
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1 and "needs a unit, bars, and a column" in r.stdout, r.stdout
        visual([{"ref": "data/y/r", "label": "L", "group": "G"}], column="b")
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0, r.stdout

    def test_visual_steps(self):
        # a worked example: figures only through rows, with a display spec; rows have cells or `pending`; steps cited
        self.write("analysis/data/w.csv", "id,value,unit,source\na,1500.5,$,[SRC:gov/test_page.html]\n")
        step = {
            "title": "T",
            "equation": ["A", "×", "B", "=", "C"],
            "cite": "[SRC:gov/test_page.html]",
            "rows": [
                {"label": "Amount", "cells": ["× {data/w/a|M2}"]},
                {"label": "Grant", "pending": "not published yet", "style": "final"},
            ],
            "notes": ["About {data/w/a|0} [SRC:gov/test_page.html]."],
            "bar": {"label": "{data/w/a}", "parts": [{"label": "S", "ref": "data/w/a"}]},
        }
        visual = lambda steps: self.write(
            "analysis/visuals/s.json",
            json.dumps({"id": "s", "kind": "steps", "title": "T", "description": "D", "steps": steps}),
        )
        visual([step])
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        table = {
            "summary": "S",
            "rows": [{"label": "W", "cells": ["{data/w/a}", "varies"]}],
            "cite": "[SRC:gov/test_page.html]",
        }
        self.write(
            "analysis/visuals/s.json",
            json.dumps({"id": "s", "kind": "steps", "title": "T", "description": "D", "steps": [step], "table": table}),
        )
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        bad_table = {"rows": [{"label": "Typed 1.00", "cells": ["x"]}]}
        self.write(
            "analysis/visuals/s.json",
            json.dumps(
                {"id": "s", "kind": "steps", "title": "T", "description": "D", "steps": [step], "table": bad_table}
            ),
        )
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 3, out
        assert "the table needs a summary" in out and "step table has no citation" in out, out
        assert "step table: 'Typed 1.00' types a number" in out, out
        bad_rows = [{"label": "Typed $25"}, {"label": "L", "cells": ["{data/w/a|K}", "{data/w/gone}"], "style": "big"}]
        visual([dict(step, cite="", rows=bad_rows, notes=["Uncited."], bar={"parts": [{"ref": "data/w/a"}]})])
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 8, out
        assert "step 1: a row needs a label and cells, or `pending`" in out, out
        assert "step 1: 'Typed $25' types a number" in out and "step 1: a row's style is result or final" in out, out
        assert "a display spec is decimals (2), millions (M2) or no unit (#)" in out, out
        assert "text ref 'data/w/gone' doesn't point to a row" in out, out
        assert "s.json: step 1 has no citation" in out and "s.json: step 1 note has no citation" in out, out
        assert "step 1: every bar part needs a label" in out, out

    def test_visual_line(self):
        # one point per x label, each a row or null (a gap, which needs a cited `gap` note); 1-4 series; one unit
        # (adr/20261205-1430-line-charts.md)
        self.write(
            "analysis/data/y.csv", "id,v,w,source\na,1,4,[SRC:gov/test_page.html]\nb,2,5,[SRC:gov/test_page.html]\n"
        )
        self.write(
            "analysis/derived/z.csv",
            "id,value,unit,kind,label,method,inputs,assumptions\nm,3,$M,derived,M,a + b,data/y.csv,\n"
            "p,30,%,derived,P,m / 10,data/y.csv,\n",
        )
        ok = {
            "id": "ok",
            "kind": "line",
            "title": "T",
            "description": "D",
            "column": "v",
            "unit": "million",
            "x_label": "Year",
            "x": ["1", "2", "3"],
            "series": [
                {"label": "L", "points": ["data/y/a", "data/y/b", "derived/z/m"]},
                {
                    "label": "W",
                    "column": "w",
                    "points": ["data/y/a", None, "data/y/b"],
                    "gap": "None for 2 [SRC:gov/test_page.html].",
                },
            ],
            "notes": ["{data/y/b:w} in 3 [SRC:gov/test_page.html]."],
            "markers": [{"x": "2", "label": "Law takes effect", "note": "In 2 [SRC:gov/test_page.html]."}],
            # columns in the text version only, checked like series (#301)
            "table_columns": [
                {
                    "label": "T",
                    "column": "w",
                    "points": [None, "data/y/a", "data/y/b"],
                    "gap": "No 1 [SRC:gov/test_page.html].",
                }
            ],
            "table_group": "Parts of L",
        }
        visual = lambda v: self.write(f"analysis/visuals/{v['id']}.json", json.dumps(v))
        visual(ok)
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        no_gap_note = {"label": "W", "column": "w", "points": ["data/y/a", None, "data/y/b"]}
        lonely = {"label": "One", "points": ["data/y/a", None, None], "gap": "Uncited."}
        short = {"label": "S" * 25, "points": ["data/y/a", "data/y/nope"]}
        mixed = {"label": "P", "points": ["derived/z/m", "derived/z/p", "derived/z/m"]}
        visual(dict(ok, id="bad", x=["1", "1", "3"], bars=[], series=[no_gap_note, lonely, short, mixed]))
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1, r.stdout
        for msg in (
            "bad.json: a line visual needs at least 3 x labels, none repeated",
            "series 'W' has a gap (null point) and needs a `gap` note",
            "series 'One' needs at least 2 points",
            "series 'One' gap has no citation",
            f"series '{'S' * 25}' needs a label of at most 24 characters",
            f"series '{'S' * 25}' has 2 points for 3 x labels",
            "point 'data/y/nope' doesn't point to a row with a number",
            "derived points mix units ($M, %)",
            "a line chart has no `bars`",
        ):
            assert msg in r.stdout, (msg, r.stdout)
        visual(dict(ok, id="bad", series=ok["series"] * 3))  # six series
        r = self.run_tool("check_citations.py")
        assert "bad.json: a line chart has one to four series" in r.stdout, r.stdout
        empty = {"label": "E", "points": [None, None, None], "gap": "None [SRC:gov/test_page.html]."}
        visual(dict(ok, id="bad", table_columns=[no_gap_note, short, empty] * 2))  # six table columns
        r = self.run_tool("check_citations.py")
        for msg in (
            "bad.json: a line chart has at most four table columns",
            "table column 'W' has a gap (null point) and needs a `gap` note",
            f"table column '{'S' * 25}' has 2 points for 3 x labels",
            "table column 'E' needs at least 1 point",
        ):
            assert msg in r.stdout, (msg, r.stdout)
        visual(dict(ok, id="bad", table_columns=[], table_group="G" * 41))
        r = self.run_tool("check_citations.py")
        for msg in (
            "bad.json: a table_group needs table_columns",
            "bad.json: a table_group label is at most 40 characters",
        ):
            assert msg in r.stdout, (msg, r.stdout)
        # a second view behind a switch (#288): named, both labels short, its series checked like the first's
        alt = {"label": "After", "series": [{"label": "L", "points": ["data/y/a", "data/y/b", "data/y/a"]}]}
        visual(dict(ok, id="two", view_label="Before", alt_view=alt))
        r = self.run_tool("check_citations.py")
        assert "two.json" not in r.stdout, r.stdout
        visual(dict(ok, id="bad", alt_view=dict(alt, label="A" * 25, series=[short])))
        r = self.run_tool("check_citations.py")
        for msg in (
            "bad.json: an alt_view needs a view_label and a label, each at most 24 characters",
            f"series '{'S' * 25}' has 2 points for 3 x labels",
        ):
            assert msg in r.stdout, (msg, r.stdout)
        no_column = {"label": "N", "points": ["data/y/a", "data/y/b", "data/y/a"]}
        visual(dict(ok, id="bad", view_label="B", column=None, alt_view=dict(alt, series=[no_column] * 5, notes=[])))
        r = self.run_tool("check_citations.py")
        for msg in (
            "bad.json: an alt_view has one to four series",
            "bad.json: each alt_view series needs a column",
            "bad.json: an alt_view holds only a label, a subtitle and series, not `notes`",
        ):
            assert msg in r.stdout, (msg, r.stdout)
        visual(dict(ok, id="bad", view_label="Before"))
        r = self.run_tool("check_citations.py")
        assert "bad.json: a view_label needs an alt_view" in r.stdout, r.stdout
        nowhere = {"x": "9", "label": "M" * 29, "note": "Uncited."}
        visual(dict(ok, id="bad", markers=[nowhere] * 4))
        r = self.run_tool("check_citations.py")
        for msg in (
            "bad.json: a line chart has at most 3 markers",
            f"marker '{'M' * 29}' is at '9', which isn't one of the x labels",
            "marker '9' needs a label of at most 28 characters",
            f"marker '{'M' * 29}' note has no citation",
        ):
            assert msg in r.stdout, (msg, r.stdout)
        bare = {"label": "T", "points": ["data/y/a", "data/y/a", "data/y/b"]}  # no column, and the visual has none
        visual(
            dict(ok, id="bad", column=None, series=[dict(s, column="v") for s in ok["series"]], table_columns=[bare])
        )
        r = self.run_tool("check_citations.py")
        assert "bad.json: a line visual needs a unit, an x_label, and a column" in r.stdout, r.stdout
        visual(dict(ok, id="bad", x_label=""))
        r = self.run_tool("check_citations.py")
        assert "bad.json: a line visual needs a unit, an x_label, and a column" in r.stdout, r.stdout

    def test_visual_calendar(self):
        # lanes of dated events read from rows (start, optional end, status, event); a rule line at one event
        # (adr/20261215-0649-calendar-visuals.md)
        self.write(
            "analysis/data/c.csv",
            "id,event,start,end,status,source\n"
            "a,Forecast,2027-02-24,,tentative,[SRC:gov/test_page.html]\n"
            "b,Session,2027-01-19,2027-06-27,set by law,[SRC:gov/test_page.html]\n"
            "m,Votes,2027-06,,expected,[SRC:gov/test_page.html]\n"
            "early,Too early,2026-01-05,,happened,[SRC:gov/test_page.html]\n"
            "back,Backwards,2027-03-01,2027-02-01,set by law,[SRC:gov/test_page.html]\n"
            "odd,Odd,2027-13-40,,maybe,[SRC:gov/test_page.html]\n"
            "vague,Vague,2027-03,,set by law,[SRC:gov/test_page.html]\n"
            "mixed,Mixed,2027-04-01,2027-05,expected,[SRC:gov/test_page.html]\n"
            "law,Law months,2027-03,2027-04,set by law,[SRC:gov/test_page.html]\n"
            "feb,Feb 31,2027-02-31,,set by law,[SRC:gov/test_page.html]\n",
        )
        ok = {
            "id": "ok",
            "kind": "calendar",
            "title": "T",
            "description": "D",
            "from": "2027-01",
            "to": "2027-07",
            "lanes": [
                {"label": "Forecasts", "events": ["data/c/a"]},
                {"label": "Legislature", "events": ["data/c/b", "data/c/m"]},
            ],
            "rule": "data/c/a",
            "notes": ["Tentative [SRC:gov/test_page.html]."],
        }
        visual = lambda v: self.write(f"analysis/visuals/{v['id']}.json", json.dumps(v))
        visual(ok)
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        lanes = [
            {"label": "L" * 25, "events": ["data/c/early", "data/c/back", "data/c/gone"]},
            {"label": "Other", "events": ["data/c/odd", "data/c/vague", "data/c/mixed", "data/c/law", "data/c/feb"]},
        ]
        visual(dict(ok, id="bad", lanes=lanes, rule="data/c/b", notes=["Uncited."]))
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1, r.stdout
        for msg in (
            f"bad.json: lane '{'L' * 25}' needs a label of at most 24 characters",
            "event data/c/early starts before 2027-01 or ends after 2027-07",
            "event data/c/back ends before it starts",
            "event data/c/gone isn't a data row",
            "event data/c/odd: start must be YYYY-MM-DD or YYYY-MM",
            "event data/c/odd: status must be one of",
            "event data/c/vague: only an expected span may give months alone",
            "event data/c/law: only an expected span may give months alone",
            "event data/c/mixed: start and end need the same precision",
            "event data/c/feb: 2027-02-31 isn't a real date",
            "bad.json: rule data/c/b must be a one-day event in a lane",
            "bad.json: note has no citation",
        ):
            assert msg in r.stdout, (msg, r.stdout)
        visual(dict(ok, id="bad", lanes=[], to="2027"))
        r = self.run_tool("check_citations.py")
        assert "bad.json: a calendar needs `from` and `to` months (YYYY-MM), from before to" in r.stdout, r.stdout
        assert "bad.json: a calendar has one to six lanes" in r.stdout, r.stdout

    def test_visual_pie(self):
        # groups inside, slices outside; slices add up to their group and groups to the total, within rounding
        # (adr/20261204-1509-pie-charts-with-our-own-css.md)
        self.write(
            "analysis/data/h.csv",
            "id,amount_million,source\nt,10.0,[SRC:gov/test_page.html]\ns,7.0,[SRC:gov/test_page.html]\n"
            "l,3.0,[SRC:gov/test_page.html]\ns1,5.1,[SRC:gov/test_page.html]\ns2,2.0,[SRC:gov/test_page.html]\n"
            "l1,2.5,[SRC:gov/test_page.html]\nl2,0.5,[SRC:gov/test_page.html]\n",
        )
        state = {
            "ref": "data/h/s",
            "label": "State",
            "slices": [{"ref": "data/h/s1", "label": "A"}, {"ref": "data/h/s2", "label": "B"}],
        }
        local = {
            "ref": "data/h/l",
            "label": "Local",
            "slices": [{"ref": "data/h/l1", "label": "C"}, {"ref": "data/h/l2", "label": "D"}],
        }
        ok = {
            "id": "ok",
            "kind": "pie",
            "title": "T",
            "description": "D",
            "column": "amount_million",
            "unit": "million",
            "total": "data/h/t",
            "notes": ["Adopted, with {data/h/l2} of D [SRC:gov/test_page.html]."],
            "groups": [state, local],
        }
        visual = lambda v: self.write(f"analysis/visuals/{v['id']}.json", json.dumps(v))
        self.write(
            "analysis/derived/z.csv",
            "id,value,unit,kind,label,method,inputs,assumptions\ns,70.0,%,derived,S,s / t,data/h.csv,\n"
            "c,25.0,%,derived,C,l1 / t,data/h.csv,\n",
        )
        visual(dict(ok, groups=[dict(state, share="derived/z/s"), local]))  # 7.0 / 10.0 = 70.0%
        # state's slices are 7.1 against 7.0: within the three half-units of rounding
        r = self.run_tool("check_citations.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout
        # c is l1's share (2.5 / 10.0 = 25.0%); on l2 (0.5 / 10.0 = 5.0%) it's wrong
        visual(
            dict(
                ok,
                id="share",
                groups=[state, dict(local, slices=[local["slices"][0], dict(local["slices"][1], share="derived/z/c")])],
            )
        )
        r = self.run_tool("check_citations.py")
        assert r.returncode == 1 and "share.json: data/h/l2: share 25.0% isn't its value over the total" in r.stdout, (
            r.stdout
        )
        visual(
            dict(ok, id="share", total=None, groups=[dict(state, share="derived/z/s"), local])
        )  # nothing to divide by
        r = self.run_tool("check_citations.py")
        assert (
            r.returncode == 1 and "share.json: data/h/s: a share needs the pie's `total` or the bar's `ref`" in r.stdout
        ), r.stdout
        self.write("analysis/visuals/share.json", json.dumps(dict(ok, id="share")))
        wide = dict(local, slices=local["slices"] * 3)  # six slices
        short = dict(state, slices=[{"ref": "data/h/s1", "label": "A"}, {"ref": "data/h/l2"}])  # 5.6, not 7.0
        visual(dict(ok, id="bad", total="data/h/s", unit="", notes=["Uncited."], groups=[short, wide]))
        r = self.run_tool("check_citations.py")
        out = r.stdout
        assert r.returncode == 1 and out.count("ERROR") == 7, out
        assert "bad.json: a pie visual needs a column and a unit" in out and "bad.json: note has no citation" in out, (
            out
        )
        assert "a pie has one or two groups of one to five slices" in out, out
        assert "group data/h/s: the group and every slice need a label" in out, out
        assert "group data/h/s: its slices add up to 5.6, not 7.0" in out, out  # 5.1 + 0.5
        assert "group data/h/l: its slices add up to 9.0, not 3.0" in out, out  # (2.5 + 0.5) three times
        assert "the groups add up to 10.0, not 7.0" in out, out  # 7.0 + 3.0 against the wrong total


if __name__ == "__main__":
    unittest.main()
