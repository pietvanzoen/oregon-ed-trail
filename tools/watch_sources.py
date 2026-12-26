#!/usr/bin/env python3
"""Find new school-funding items on watched feeds and archived documents whose text changed; write a digest.

    python3 tools/watch_sources.py --out digest.md [--measures measures.json]

Feeds are listed in watch/feeds.csv (kind `rss`; `links`: every <a> whose href contains `match`; `hearings`: the
Legislature's OData CommitteeMeetings query, one item per held meeting; `measures`: its OData Measures query, one
item per filed bill; `newsletters`: a legislator's "Newsletters" list feed, one item per newsletter; or `videos`: a
YouTube channel's feed, one item per full-length video). A feed item is new if its URL isn't in watch/seen.txt or
already queued; a press release goes in the digest only if its title or description matches a keyword (a bill: its
catch line or relating-to clause); a hearing, a newsletter or a video always does (the feed's query picks the
committees; the feeds.csv rows pick the members and channels). Changed documents come from
sources/_versions_log.csv (the fetch-sources weekly refresh); a change whose extracted text is identical (markup
only) is skipped. --measures saves the `measures` feed's response for tools/olis_bills.py, so the bills are pulled
once. Every item looked at is added to watch/seen.txt. No file is written when nothing is new. Runs in
the watch-sources GitHub Action; triage of the digest is a separate step (RUNBOOK).
"""

import argparse
import csv
import datetime
import difflib
import html
import html.parser
import http.client
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import xml.etree.ElementTree as ET
import zoneinfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, manifest_by_path, read_queue, text_path
from fetch_sources import VERSIONS_LOG, _describe, download

FEEDS = os.path.join(ROOT, "watch", "feeds.csv")
SEEN = os.path.join(ROOT, "watch", "seen.txt")
SALEM = zoneinfo.ZoneInfo("America/Los_Angeles")
KEYWORDS = (
    "school",
    "education",
    "student",
    "teacher",
    "State School Fund",
    "Education Stability Fund",
    "reserve",
    "Rainy Day",
    "forecast",
    "budget",
    "PERS",
    "public employee retirement",  # bills say "Relating to public employee retirement"
    "QEM",
    "kicker",
    "legislative measure",  # the resolution setting a session's deadlines, which go on the timeline by hand
)
# longest first, so "Education Stability Fund" wins over "education"
KEYWORD_RE = re.compile(
    r"\b(" + "|".join(re.escape(k) for k in sorted(KEYWORDS, key=len, reverse=True)) + r")s?\b", re.IGNORECASE
)


def keywords(text):
    """Distinct keywords in text, lowercased, in order of first match."""
    return list(dict.fromkeys(m.lower() for m in KEYWORD_RE.findall(text)))


def refusal_text(e):
    """The server name and the start of the page's text in a refused request (an HTTPError), on one line."""
    try:
        page = e.read(20_000).decode("utf-8", "replace")
    except (OSError, http.client.HTTPException) as err:  # a dropped connection mustn't stop the other feeds
        page = f"not read ({type(err).__name__})"
    # not html_to_text, which drops <noscript> and headers, where a refusal often puts its message
    page = html.unescape(re.sub(r"(?s)<(style|script)\b.*?(</\1>|$)|<[^>]*>", " ", page))
    line = f"server: {e.headers.get('Server')}; page: {' '.join(page.split())[:500]}"
    return line.replace("##[", "#[")  # the Actions log reads ##[...] as a command


def rss_items(data):
    """(title, url, description) per <item>."""
    out = []
    for item in ET.fromstring(data).iter("item"):
        title, link = (item.findtext("title") or "").strip(), (item.findtext("link") or "").strip()
        if link:
            out.append((title, link, (item.findtext("description") or "").strip()))
    return out


class _Links(html.parser.HTMLParser):
    def __init__(self, base, match):
        super().__init__()
        self.base, self.match, self.out, self.open, self.text = base, match, {}, None, []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and self.match in (a.get("href") or ""):
            self.open, self.text = urllib.parse.urljoin(self.base, a["href"]), []
            if self.open not in self.out or not self.out[self.open]:
                self.out[self.open] = (a.get("title") or "").strip()

    def handle_data(self, data):
        if self.open:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == "a" and self.open:
            if not self.out[self.open]:
                self.out[self.open] = " ".join("".join(self.text).split())
            self.open = None


def link_items(data, base, match):
    """(title, url, '') per distinct link whose href contains match; title from the title attribute or link text."""
    p = _Links(base, match)
    p.feed(data.decode("utf-8", "replace"))
    return [(t, u, "") for u, t in p.out.items()]


HEARING_PREFIXES = (("JWM", "Ways and Means"), ("H", "House"), ("S", "Senate"), ("J", "Joint"))


def hearing_items(data, today):
    """(title, meeting materials URL, '') per meeting held before today in an OData CommitteeMeetings
    response. Cancelled, upcoming and same-day meetings are left out, so they aren't marked seen before the recording
    is posted. today: "YYYY-MM-DD", Salem date."""
    out = []
    for m in json.loads(data)["value"]:
        when = m["MeetingDate"][:16]  # Salem local time, no zone
        if m["MeetingStatus"] != "Scheduled" or when[:10] >= today:
            continue
        code = m["CommitteeCode"]
        chamber = next((v for k, v in HEARING_PREFIXES if code.startswith(k)), "")
        name = (m.get("Committee") or {}).get("CommitteeName") or code
        slug = when.replace("T", "-").replace(":", "-")
        url = f"https://olis.oregonlegislature.gov/liz/{m['SessionKey']}/Committees/{code}/{slug}/MeetingMaterials"
        out.append((f"{chamber} {name} ({code}) hearing, {when.replace('T', ' ')}".lstrip(), url, ""))
    return out


def measure_items(data):
    """(catch line, OLIS overview URL, relating-to clause) per measure in an OData Measures response.
    shortcut: one session per feeds.csv row; add a row for a special session (e.g. 2027S1)."""
    out = []
    for m in json.loads(data)["value"]:
        bill = f"{m['MeasurePrefix']} {m['MeasureNumber']}"
        url = f"https://olis.oregonlegislature.gov/liz/{m['SessionKey']}/Measures/Overview/{bill.replace(' ', '')}"
        out.append((f"{bill}: {m['CatchLine'] or ''}".strip(), url, (m.get("RelatingTo") or "").strip()))
    return out


def newsletter_items(data, base):
    """(title, newsletter URL, '') per item of a member's "Newsletters" list feed (SharePoint listfeed.aspx), whose items
    have no title of their own: the link to the newsletter is in the description. An item with no link is skipped."""
    return [link for _, _, desc in rss_items(data) for link in link_items(desc.encode(), base, "http")[:1]]


ATOM = "{http://www.w3.org/2005/Atom}"


def video_items(data):
    """(title, URL, upload date in Salem) per full-length video in a YouTube channel feed; Shorts are left out.
    shortcut: the feed holds the channel's last 15 videos, enough for a daily run."""
    entries = ET.fromstring(data).findall(f"{ATOM}entry")
    if not entries:
        raise ValueError("no videos in the channel feed (has its layout changed?)")
    items = []
    for e in entries:
        posted = datetime.datetime.fromisoformat(e.findtext(f"{ATOM}published")).astimezone(SALEM)
        items.append((e.findtext(f"{ATOM}title"), e.find(f"{ATOM}link").get("href"), posted.strftime("%Y-%m-%d")))
    return [i for i in items if "/shorts/" not in i[1]]


def text_change(old, new):
    """(added, removed) lines between two extracted texts, ignoring blank lines and spacing. Each is (line, the lines on
    the other side of its block), so the digest can show where a long line differs."""
    old, new = ([" ".join(x.split()) for x in t.splitlines() if x.strip()] for t in (old, new))
    added, removed = [], []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, old, new).get_opcodes():
        if op != "equal":
            added += [(x, old[i1:i2]) for x in new[j1:j2]]
            removed += [(x, new[j1:j2]) for x in old[i1:i2]]
    return added, removed


CHANGE_LINES, CHANGE_REMOVED, CHANGE_WIDTH = 5, 2, 200


def _excerpt(line, others):
    """At most CHANGE_WIDTH characters of a line, from a little before it first differs from the closest of `others`.
    shortcut: a second change further along a long line isn't shown; triage compares the archived texts."""
    if len(line) <= CHANGE_WIDTH:
        return line
    start = max((len(os.path.commonprefix([line, x])) for x in others), default=0)
    cut = "…" + line[start - 40 :] if start > 40 else line
    return cut if len(cut) <= CHANGE_WIDTH else cut[: CHANGE_WIDTH - 1] + "…"


def change_lines(added, removed):
    """Digest sub-items showing the first changed lines, in code marks so page text can't mention or link anything."""
    shown = [("+", x) for x in added[: CHANGE_LINES - min(CHANGE_REMOVED, len(removed))]]
    shown += [("-", x) for x in removed[: CHANGE_LINES - len(shown)]]
    out = ["  - `{} {}`".format(mark, _excerpt(*x).replace("`", "'")) for mark, x in shown]
    if more := len(added) + len(removed) - len(shown):
        out.append(f"  - and {more} more")
    return out


def _text(rel):
    path = text_path(rel)
    return open(path, encoding="utf-8", errors="replace").read() if path else None


def changed_docs(seen):
    """(key, digest entry) for each versions-log row not yet seen whose extracted text changed."""
    if not os.path.exists(VERSIONS_LOG):
        return [], []
    found, quiet = [], []
    for r in csv.DictReader(open(VERSIONS_LOG, newline="", encoding="utf-8")):
        key = f"changed:{r['path']}@{r['detected_at']}"  # the log row, not the content: A->B->A is a change too
        if key in seen:
            continue
        # shortcut: compares with the current text, so a path changed twice since the last run shows its total change
        old, new = _text(r["prior_copy"]), _text(r["path"])
        if old is None or new is None:
            found.append((key, f"- `{r['path']}`: changed {r['detected_at'][:10]}, no extracted text to compare"))
        elif not any(change := text_change(old, new)):
            quiet.append(key)
        else:
            added, removed = change
            head = f"- `{r['path']}`: changed {r['detected_at'][:10]}, +{len(added)}/-{len(removed)} text lines"
            found.append((key, "\n".join([head, *change_lines(added, removed)])))
    return found, quiet


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--measures")
    args = ap.parse_args()

    seen = set(open(SEEN, encoding="utf-8").read().split("\n")) if os.path.exists(SEEN) else set()
    new_keys, releases, bills, hearings, newsletters, videos, failures = [], [], [], [], [], [], []
    today = datetime.datetime.now(SALEM).strftime("%Y-%m-%d")
    have = {urllib.parse.unquote(r["url"].strip()) for r in [*read_queue(), *manifest_by_path().values()]}
    feeds = list(csv.DictReader(open(FEEDS, newline="", encoding="utf-8")))
    # the first `measures` row only: olis_bills.py takes its session from that one
    session_url = next((f["url"] for f in feeds if f["kind"] == "measures"), None)
    for feed in feeds:
        try:
            data, final_url, _ = download(feed["url"])
            if feed["kind"] == "rss":
                items = rss_items(data)
            elif feed["kind"] == "hearings":
                items = hearing_items(data, today)
            elif feed["kind"] == "measures":
                items = measure_items(data)
                if feed["url"] == session_url and args.measures:
                    with open(args.measures, "wb") as f:
                        f.write(data)
            elif feed["kind"] == "newsletters":
                items = newsletter_items(data, final_url)
                if len(rss_items(data)) > 1 and not items:  # one item with no link yet can be a draft
                    raise ValueError("items with no newsletter link (has the list's layout changed?)")
            elif feed["kind"] == "videos":
                items = video_items(data)
            else:
                items = link_items(data, final_url, feed["match"])
        except Exception as e:  # noqa: BLE001
            failures.append(f"{feed['name']}: {_describe(e)}")
            if isinstance(e, urllib.error.HTTPError) and e.code == 403:
                print(f"  refused, {feed['name']}: {refusal_text(e)}", file=sys.stderr)
            continue
        # no meeting held, bill filed, newsletter sent or full-length video posted lately is normal
        if not items and feed["kind"] not in ("hearings", "measures", "newsletters", "videos"):
            failures.append(f"{feed['name']}: no items found (has the page layout changed?)")
        for title, url, desc in items:
            key = f"item:{url}"
            if key in seen or key in new_keys:
                continue
            new_keys.append(key)
            if urllib.parse.unquote(url) in have:
                continue
            link = urllib.parse.quote(url, safe=":/?&=%#,;+@!$'()*~")
            if feed["kind"] == "newsletters":  # titles are generic ("Happy Holidays!"), so every one is listed
                newsletters.append(f"- [{title or url}]({link}): {feed['name']}")
            elif feed["kind"] == "videos":  # "Holds Media Availability" matches no keyword, so every one is listed
                videos.append(f"- [{title}]({link}): posted {desc}. {feed['name']}")
            elif feed["kind"] == "hearings":
                hearings.append(f"- [{title}]({link}): recording, agenda and Recording Log")
            elif hits := keywords(f"{title} {desc}"):
                who = desc or feed["name"]
                line = f"- [{title or url}]({link}): {who.rstrip('.')}. Matched: {', '.join(hits)}"
                (bills if feed["kind"] == "measures" else releases).append(line)
    docs, quiet = changed_docs(seen)
    new_keys += [k for k, _ in docs] + quiet

    if releases or bills or newsletters or hearings or videos or docs:
        parts = []
        if releases:
            parts += [f"### New press releases ({len(releases)})", "", *releases, ""]
        if bills:
            parts += [f"### New bills ({len(bills)})", "", *bills, ""]
        if newsletters:
            parts += [f"### New newsletters ({len(newsletters)})", "", *newsletters, ""]
        if hearings:
            parts += [f"### New hearings ({len(hearings)})", "", *hearings, ""]
        if videos:
            parts += [f"### New videos ({len(videos)})", "", *videos, ""]
        if docs:
            parts += [f"### Archived documents whose text changed ({len(docs)})", "", *(d for _, d in docs), ""]
        with open(args.out, "w", encoding="utf-8") as f:
            f.write("\n".join(parts))
    if new_keys:
        with open(SEEN, "w", encoding="utf-8") as f:
            f.write("\n".join(sorted((seen | set(new_keys)) - {""})) + "\n")
    print(
        f"new press releases {len(releases)}, bills {len(bills)}, newsletters {len(newsletters)}, hearings {len(hearings)}, "
        f"videos {len(videos)}, changed documents {len(docs)}, feeds failed {len(failures)}"
    )
    for msg in failures:
        print(f"  ! {msg}", file=sys.stderr)
        if os.environ.get("GITHUB_ACTIONS") == "true":
            print(f"::error title=Feed not read::{msg}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
