import io
import os
import sys
import unittest
import urllib.error
from email.message import Message
from unittest import mock

from helpers import PAGE, ArchiveTest  # isort: skip  (puts tools/ on the import path)
import watch_sources
from watch_sources import (
    change_lines,
    hearing_items,
    keywords,
    link_items,
    measure_items,
    newsletter_items,
    refusal_text,
    rss_items,
    text_change,
    video_items,
)

RSS = b"""<?xml version="1.0"?><rss version="2.0"><channel><title>Feed</title>
<item><title>Statement on the Revenue Forecast</title><link>https://leg.x/a b.pdf</link>
<description>Senator A</description></item>
<item><title>Highway Ribbon Cutting</title><link>https://leg.x/c.pdf</link><description>Senator B</description></item>
<item><title>Seen before: school budget</title><link>https://leg.x/seen.pdf</link><description>C</description></item>
<item><title>Already queued: school funding</title><link>https://leg.x/queued%20doc.pdf</link><description>D</description></item>
</channel></rss>"""

MEASURES = b"""{"value": [
  {"SessionKey": "2027R1", "MeasurePrefix": "SB", "MeasureNumber": 12,
   "CatchLine": "Prohibits school districts from closing schools.", "RelatingTo": "Relating to school closures."},
  {"SessionKey": "2027R1", "MeasurePrefix": "HB", "MeasureNumber": 3001,
   "CatchLine": "Changes speed limits.", "RelatingTo": "Relating to highways."}]}"""

# A member's SharePoint "Newsletters" list feed: the item has no title; the newsletter's link is in the description.
NEWSLETTERS = b"""<?xml version="1.0"?><rss version="2.0"><channel><title>Newsletters</title>
<item><title>(no title)</title><link>https://leg.x/m/Lists/newsletters/DispForm.aspx?ID=2</link>
<description>&lt;div&gt;&lt;b&gt;URL and Title:&lt;/b&gt; &lt;a href="https://n.x/one"&gt;Last Newsletter &amp;#39;til Fall&lt;/a&gt;&lt;/div&gt;</description></item>
<item><title>(no title)</title><link>https://leg.x/m/Lists/newsletters/DispForm.aspx?ID=1</link>
<description>&lt;div&gt;&lt;b&gt;E-Newsletter:&lt;/b&gt; &lt;a target="_blank" href='https://n.x/two'&gt;Week &lt;b&gt;2&lt;/b&gt;&lt;/a&gt;&lt;/div&gt;</description></item>
<item><title>(no title)</title><link>https://leg.x/m/Lists/newsletters/DispForm.aspx?ID=0</link>
<description>&lt;div&gt;&lt;a name="top"&gt;&lt;/a&gt;no link yet&lt;/div&gt;</description></item>
</channel></rss>"""

VIDEOS = b"""<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Gov A</title>
<entry><title>Gov A Unveils Budget 12.01.2026</title><link rel="alternate" href="https://www.youtube.com/watch?v=abc"/>
<published>2026-12-02T03:08:00+00:00</published></entry>
<entry><title>Gov A at a school</title><link rel="alternate" href="https://www.youtube.com/shorts/def"/>
<published>2026-12-02T20:08:00+00:00</published></entry></feed>"""


class Helpers(unittest.TestCase):
    def test_keywords(self):
        # whole words only (PERS is not "personal"), plural s allowed, longest phrase wins, each listed once
        assert keywords("Personal days") == []
        assert keywords("PERS and the Education Stability Fund; schools, School") == [
            "pers",
            "education stability fund",
            "school",
        ]
        assert keywords("Relating to public employee retirement; the Public Employees Retirement System") == [
            "public employee retirement"
        ]

    def test_keywords_match_session_deadline_resolutions(self):
        # from the catch lines of 2025 HCR 15, 2023 HCR 23 and 2025 SCR 34 (for the 2026 session)
        for title in (
            "Establishes deadlines for the completion of legislative measures for the 2025 regular session",
            "Establishes deadlines for completion of legislative measures for 2023 regular session",
            "Establishes limitations and deadlines for legislative measures for the 2026 regular session",
        ):
            assert keywords(title) == ["legislative measure"], title

    def test_rss_items(self):
        items = rss_items(RSS)
        assert items[0] == ("Statement on the Revenue Forecast", "https://leg.x/a b.pdf", "Senator A")
        assert len(items) == 4

    def test_link_items(self):
        page = (
            b'<a href="/Posts">All</a><a href="/Posts/Post/one" title="One &amp; Two">x</a>'
            b'<a href="/Posts/Post/two"><h2>Second  <em>school</em> post</h2></a><a href="/Posts/Post/one">again</a>'
        )
        assert link_items(page, "https://gov.x/list", "/Posts/Post/") == [
            ("One & Two", "https://gov.x/Posts/Post/one", ""),
            ("Second school post", "https://gov.x/Posts/Post/two", ""),
        ]

    def test_hearing_items(self):
        # meetings held before today only: the cancelled one and today's are left out
        data = b"""{"value": [
          {"SessionKey": "2027R1", "CommitteeCode": "HED", "MeetingDate": "2027-01-20T15:00:00",
           "MeetingStatus": "Scheduled", "Committee": {"CommitteeName": "Education"}},
          {"SessionKey": "2027R1", "CommitteeCode": "JWMED", "MeetingDate": "2027-01-19T13:00:00",
           "MeetingStatus": "Scheduled", "Committee": {"CommitteeName": "Education"}},
          {"SessionKey": "2027R1", "CommitteeCode": "SED", "MeetingDate": "2027-01-19T08:00:00",
           "MeetingStatus": "Cancelled", "Committee": {"CommitteeName": "Education"}},
          {"SessionKey": "2027I1", "CommitteeCode": "EB", "MeetingDate": "2027-01-18T09:00:00",
           "MeetingStatus": "Scheduled", "Committee": {"CommitteeName": "Emergency Board"}}]}"""
        assert hearing_items(data, "2027-01-20") == [
            (
                "Ways and Means Education (JWMED) hearing, 2027-01-19 13:00",
                "https://olis.oregonlegislature.gov/liz/2027R1/Committees/JWMED/2027-01-19-13-00/MeetingMaterials",
                "",
            ),
            (  # no chamber prefix for the Emergency Board, and no leading space
                "Emergency Board (EB) hearing, 2027-01-18 09:00",
                "https://olis.oregonlegislature.gov/liz/2027I1/Committees/EB/2027-01-18-09-00/MeetingMaterials",
                "",
            ),
        ]

    def test_measure_items(self):
        # one item per filed measure, linked to its OLIS overview page; the catch line is the title
        assert measure_items(MEASURES)[0] == (
            "SB 12: Prohibits school districts from closing schools.",
            "https://olis.oregonlegislature.gov/liz/2027R1/Measures/Overview/SB12",
            "Relating to school closures.",
        )
        assert len(measure_items(MEASURES)) == 2

    def test_newsletter_items(self):
        # title and URL from the link in the description, entities and markup removed; an item with no link is skipped
        assert newsletter_items(NEWSLETTERS, "https://leg.x/feed") == [
            ("Last Newsletter 'til Fall", "https://n.x/one", ""),
            ("Week 2", "https://n.x/two", ""),
        ]

    def test_video_items(self):
        # full-length videos only, with the upload date in Salem (7:08 p.m. on Dec. 1); a feed with no entries at all is an error, all Shorts isn't
        assert video_items(VIDEOS) == [
            ("Gov A Unveils Budget 12.01.2026", "https://www.youtube.com/watch?v=abc", "2026-12-01")
        ]
        assert video_items(VIDEOS.replace(b"watch?v=", b"shorts/")) == []
        with self.assertRaises(ValueError):
            video_items(b'<feed xmlns="http://www.w3.org/2005/Atom"><title>Gov A</title></feed>')

    def test_refusal_text(self):
        headers = Message()
        headers["Server"] = "Firewall/1"
        body = b"<html><head><style>p{color:red}</style></head>\n<p>Access denied.\r\n::error::x</p> <noscript>ID&nbsp;12 ##[error]</noscript></html>"
        e = urllib.error.HTTPError("https://leg.x/", 403, "Forbidden", headers, io.BytesIO(body))
        assert refusal_text(e) == "server: Firewall/1; page: Access denied. ::error::x ID 12 #[error]"
        long = urllib.error.HTTPError("https://leg.x/", 403, "Forbidden", Message(), io.BytesIO(b"a" * 900))
        assert refusal_text(long) == "server: None; page: " + "a" * 500
        long.read = mock.Mock(side_effect=TimeoutError)
        assert refusal_text(long) == "server: None; page: not read (TimeoutError)"

    def test_text_change(self):
        # blank lines and spacing don't count; each changed line comes with the lines it may have replaced
        assert text_change("a\n\nb  c\n", "a\nb c\n\n") == ([], [])
        added, removed = text_change("a\nb\nc\nd\n", "a\nB\nd\ne\n")
        assert added == [("B", ["b", "c"]), ("e", [])] and removed == [("b", ["B"]), ("c", ["B"])]

    def test_change_lines(self):
        # five lines at most, added first, two kept for removed ones; code marks so page text can't mention or link anything
        assert change_lines([("see `x` @someone", [])], []) == ["  - `+ see 'x' @someone`"]
        new, old = [(f"n{i}", []) for i in range(7)], [(f"o{i}", []) for i in range(7)]
        assert change_lines(new, old) == [f"  - `{x}`" for x in ("+ n0", "+ n1", "+ n2", "- o0", "- o1")] + [
            "  - and 9 more"
        ]
        assert change_lines(new, old[:1])[3:] == ["  - `+ n3`", "  - `- o0`", "  - and 3 more"]
        assert len(change_lines([], old)) == 6 and len(change_lines(new[:1], old)) == 6

    def test_change_lines_long_line(self):
        # a long line is cut to where it first differs, also when a new line above it shifts the block
        old, new = "a" * 300 + "$1" + "b" * 300, "a" * 300 + "$2" + "b" * 300
        heading, added, removed = change_lines(*text_change(old, "New heading\n" + new))
        assert heading == "  - `+ New heading`" and "a$2b" in added and "a$1b" in removed, (added, removed)
        assert added.startswith("  - `+ …aaa") and added.endswith("b…`") and len(added) == 208
        assert change_lines([("a" * 300, [])], []) == ["  - `+ " + "a" * 199 + "…`"]


class WatchSources(ArchiveTest):
    fetch = False

    def setUp(self):
        super().setUp()
        PAGE["body"] = RSS
        self.write("watch/feeds.csv", f"name,kind,url,match\nTest feed,rss,{self.url},\n")
        self.write("watch/seen.txt", "item:https://leg.x/seen.pdf\n")
        self.write("sources/_queue.csv", "https://leg.x/queued doc.pdf,leg/q.pdf,Q,,leg,\n", mode="a")
        self.write("sources/gov/a.html.txt", "Budget: $2\n")
        self.write("sources/gov/_prior/a.2026-12-01.html.txt", "Budget: $1\n")
        self.write("sources/gov/c.pdf.txt", "")
        self.write("sources/gov/_prior/c.2026-12-01.pdf.txt", "")
        self.write("sources/gov/c.pdf.ocr.txt", "Total: $5\n")
        self.write("sources/gov/_prior/c.2026-12-01.pdf.ocr.txt", "Total: $4\n")
        self.write("sources/gov/b.html.txt", "Same text\n")
        self.write("sources/gov/_prior/b.2026-12-01.html.txt", "Same   text\n\n")
        self.write(
            "sources/_versions_log.csv",
            "path,prior_copy,old_sha256,new_sha256,detected_at\n"
            "gov/a.html,gov/_prior/a.2026-12-01.html,o1,n1,2026-12-07T14:20:00+00:00\n"
            "gov/b.html,gov/_prior/b.2026-12-01.html,o2,n2,2026-12-07T14:20:00+00:00\n"
            "gov/c.pdf,gov/_prior/c.2026-12-01.pdf,o3,n3,2026-12-07T14:20:00+00:00\n",
        )

    def test_digest_then_nothing_new(self):
        out = f"{self.root}/digest.md"
        r = self.run_tool("watch_sources.py", "--out", out)
        assert r.returncode == 0, r.stderr
        digest = self.read("digest.md")
        assert "### New press releases (1)" in digest, digest
        assert "[Statement on the Revenue Forecast](https://leg.x/a%20b.pdf): Senator A. Matched: forecast" in digest
        assert "Ribbon" not in digest and "Seen before" not in digest and "Already queued" not in digest
        assert (
            "- `gov/a.html`: changed 2026-12-07, +1/-1 text lines\n  - `+ Budget: $2`\n  - `- Budget: $1`\n" in digest
        ), digest
        assert "- `gov/c.pdf`: changed 2026-12-07, +1/-1 text lines" in digest  # OCR text, not the empty .txt
        assert "gov/b.html" not in digest
        seen = self.read("watch/seen.txt").splitlines()
        assert (
            len(seen) == 7
            and "item:https://leg.x/c.pdf" in seen
            and "changed:gov/b.html@2026-12-07T14:20:00+00:00" in seen
        ), seen

        os.remove(out)
        r = self.run_tool("watch_sources.py", "--out", out)
        assert r.returncode == 0 and not os.path.exists(out), r.stdout

    def test_new_bills(self):
        # matching bills get their own section; no bills filed yet is not a failure
        PAGE["body"] = MEASURES
        self.write("watch/feeds.csv", f"name,kind,url,match\nBills,measures,{self.url},\n")
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest.md", "--measures", f"{self.root}/m.json")
        assert r.returncode == 0, r.stderr
        assert self.read("m.json").encode() == MEASURES  # for tools/olis_bills.py, which then needn't pull them again
        digest = self.read("digest.md")
        assert "### New bills (1)" in digest, digest
        assert (
            "- [SB 12: Prohibits school districts from closing schools.]"
            "(https://olis.oregonlegislature.gov/liz/2027R1/Measures/Overview/SB12): "
            "Relating to school closures. Matched: school" in digest
        ), digest
        assert "HB 3001" not in digest and "New press releases" not in digest
        assert "item:https://olis.oregonlegislature.gov/liz/2027R1/Measures/Overview/HB3001" in self.read(
            "watch/seen.txt"
        )
        PAGE["body"] = b'{"value": []}'
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest2.md")
        assert r.returncode == 0 and not os.path.exists(f"{self.root}/digest2.md"), r.stderr

    def test_first_measures_row_is_saved(self):
        # a special session's row comes second; olis_bills.py follows the first
        feeds = self.write("watch/feeds.csv", "name,kind,url,match\nR,measures,regular,\nS,measures,special,\n")
        out = f"{self.root}/m.json"

        def run(answers):
            with (
                mock.patch.multiple(watch_sources, FEEDS=feeds, SEEN=f"{self.root}/seen.txt"),
                mock.patch.object(watch_sources, "changed_docs", return_value=([], [])),
                mock.patch.object(watch_sources, "download", lambda url: (answers[url], url, "")),
                mock.patch.object(sys, "argv", ["x", "--out", f"{self.root}/d.md", "--measures", out]),
            ):
                return watch_sources.main()

        special = {"special": b'{"value": []}'}
        assert run(special) == 1 and not os.path.exists(out)  # the first row's download failed
        assert run(special | {"regular": MEASURES}) == 0 and self.read("m.json").encode() == MEASURES

    def test_newsletters(self):
        # every newsletter is listed, whatever its title; an empty list feed is normal; items with no link are a failure
        PAGE["body"] = NEWSLETTERS
        self.write("watch/feeds.csv", f"name,kind,url,match\nSen. A newsletters,newsletters,{self.url},\n")
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest.md")
        assert r.returncode == 0, r.stderr
        digest = self.read("digest.md")
        assert "### New newsletters (2)" in digest, digest
        assert "- [Last Newsletter 'til Fall](https://n.x/one): Sen. A newsletters" in digest, digest
        assert "- [Week 2](https://n.x/two): Sen. A newsletters" in digest, digest
        assert "item:https://n.x/two" in self.read("watch/seen.txt")
        PAGE["body"] = b'<?xml version="1.0"?><rss version="2.0"><channel><title>t</title></channel></rss>'
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest2.md")
        assert r.returncode == 0, r.stderr
        head, *items = NEWSLETTERS.split(b"<item>")
        PAGE["body"] = head + b"<item>" + items[2]  # one item with no link: a draft, not a failure
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest3.md")
        assert r.returncode == 0, r.stderr
        PAGE["body"] = head + (b"<item>" + items[2].replace(b"</channel></rss>", b"")) * 2 + b"</channel></rss>"
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest4.md")
        assert r.returncode == 1 and "Sen. A newsletters: ValueError: items with no newsletter link" in r.stderr, (
            r.stderr
        )

    def test_videos(self):
        # listed whatever the title, Shorts left out; a channel whose recent videos are all Shorts isn't a failure
        PAGE["body"] = VIDEOS
        self.write("sources/_versions_log.csv", "path,prior_copy,old_sha256,new_sha256,detected_at\n")  # videos only
        self.write("watch/feeds.csv", f"name,kind,url,match\nVideos: Gov. A,videos,{self.url},\n")
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest.md")
        assert r.returncode == 0, r.stderr
        digest = self.read("digest.md")
        line = "- [Gov A Unveils Budget 12.01.2026](https://www.youtube.com/watch?v=abc): posted 2026-12-01. Videos: Gov. A"
        assert "### New videos (1)" in digest and line in digest and "shorts" not in digest, digest
        PAGE["body"] = VIDEOS.replace(b"watch?v=", b"shorts/")
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest2.md")
        assert r.returncode == 0 and not os.path.exists(f"{self.root}/digest2.md"), r.stderr

    def test_feed_failure(self):
        self.write("watch/feeds.csv", f"name,kind,url,match\nGone feed,rss,{self.url}/gone,\n")
        r = self.run_tool("watch_sources.py", "--out", f"{self.root}/digest.md")
        assert r.returncode == 1 and "Gone feed: HTTP 404" in r.stderr, r.stderr
        assert "gov/a.html" in self.read("digest.md")


if __name__ == "__main__":
    unittest.main()
