#!/usr/bin/env python3
"""Check sources/_queue.csv rows and archived files against the conventions in .claude/rules/sources.md.

    python3 tools/check_sources.py      # errors fail (exit 1); warnings are printed for a reviewer to judge

Errors:
  - queue row: missing url/path/title/kind, non-http(s) URL, duplicate URL, top folder not in .claude/rules/sources.md's list,
    OLIS path without a session folder (e.g. legislature/olis/2025R1/...), or a news site URL (news is never
    archived: add a record to sources/news/index.jsonl instead)
  - archived file under sources/ with no line in sources/_manifest.jsonl
  - two manifest records for one path and fetch time, two sources/_versions_log.csv rows for one prior copy, or a
    path's manifest records out of fetch-time order
    (the last line per path is the current copy). These files merge with merge=union (.gitattributes), which keeps
    both sides' lines in whatever order they meet, so these checks catch what a union merge can get wrong
Warnings:
  - queue row from a host that isn't a known government site (a reviewer checks it's the official copy)
  - queue row URL and path with different file types (e.g. a .pdf URL saved as .html)
"""

import csv
import os
import re
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import MANIFEST, SOURCES, manifest_by_path, read_jsonl, read_queue

TOP_DIRS = {"gov", "legislature", "ode", "fiscal", "reference", "districts", "orgs"}
NEWS_HOSTS = {
    "katu.com",
    "ktvz.com",
    "wweek.com",
    "klcc.org",
    "newsfromthestates.com",
    "opb.org",
    "oregonlive.com",
    "salemreporter.com",
    "oregoncapitalchronicle.com",
    "statesmanjournal.com",
    "registerguard.com",
    "koin.com",
    "kgw.com",
    "kptv.com",
    "portlandtribune.com",
    "pamplinmedia.com",
    "oregonjournalismproject.org",
    "bendbulletin.com",
    "eastoregonian.com",
}
OFFICIAL_SUFFIXES = (".oregon.gov", ".oregonlegislature.gov", ".state.or.us", ".k12.or.us", ".gov")
# meetings.boardbook.org: BoardBook, where PPS publishes its board documents; m-download.invintus.com: the
# Legislature's video host, whose player links each hearing's MP3
OFFICIAL_HOSTS = {
    "oregon.gov",
    "oregonlegislature.gov",
    "oregonencyclopedia.org",
    "meetings.boardbook.org",
    "m-download.invintus.com",
}
OLIS_RE = re.compile(r"^legislature/olis/\d{4}[RIS]\d/[^/]+$")


def host_matches(host, names):
    return any(host == n or host.endswith("." + n) for n in names)


def official(host):
    """True for a government host or one listed above; False for anything else, news sites included."""
    return not host_matches(host, NEWS_HOSTS) and (host in OFFICIAL_HOSTS or host.endswith(OFFICIAL_SUFFIXES))


def ext(s):
    return os.path.splitext(urllib.parse.urlparse(s).path if "://" in s else s)[1].lower()


def check_union_merged(errors):
    """The files .gitattributes merges with merge=union: no line twice; each path's manifest lines in fetch order."""
    seen, last = {}, {}
    for n, rec in enumerate(read_jsonl(MANIFEST), 1):
        path, at = rec.get("path"), rec.get("fetched_at") or ""
        where = f"sources/_manifest.jsonl record {n}"
        if (path, at) in seen:  # a union merge keeps both sides' versions of a record both edited
            errors.append(f"{where}: {path} fetched at {at} is also record {seen[path, at]}; keep one")
        seen.setdefault((path, at), n)
        if at < last.get(path, ""):
            errors.append(f"{where}: {path} fetched before its record above; keep each path's records in fetch order")
        last[path] = max(at, last.get(path, ""))
    log = os.path.join(SOURCES, "_versions_log.csv")
    if os.path.exists(log):
        with open(log, newline="", encoding="utf-8") as f:
            rows = {}
            for n, row in enumerate(csv.DictReader(f), 2):
                key = (row.get("path"), row.get("prior_copy"))
                if key in rows:
                    errors.append(f"sources/_versions_log.csv:{n}: {key[1]} is also logged on line {rows[key]}")
                rows.setdefault(key, n)


def main():
    errors, warnings = [], []
    seen = {}
    for n, r in enumerate(read_queue(), 2):
        where = f"sources/_queue.csv:{n}"
        url, path = (r.get("url") or "").strip(), (r.get("path") or "").strip()
        for k in ("path", "title", "kind"):
            if not (r.get(k) or "").strip():
                errors.append(f"{where}: missing {k}")
        u = urllib.parse.urlparse(url)
        host = (u.hostname or "").lower()
        if u.scheme not in ("http", "https"):
            errors.append(f"{where}: URL must be http(s): {url}")
        if url in seen:
            errors.append(f"{where}: same URL as line {seen[url]}")
        seen[url] = n
        if path.split("/", 1)[0] not in TOP_DIRS:
            errors.append(f"{where}: path {path} must start with one of {', '.join(sorted(TOP_DIRS))}/")
        if path.startswith("legislature/olis/") and not OLIS_RE.match(path):
            errors.append(f"{where}: OLIS path needs a session folder: legislature/olis/<2025R1>/<docId>_<slug>")
        if host_matches(host, NEWS_HOSTS):
            errors.append(f"{where}: {host} is a news site; add a news record instead of archiving the article")
        elif not official(host):
            warnings.append(f"{where}: {host} isn't a known government site; check this is the official copy")
        ue, pe = ({".htm": ".html"}.get(e, e) for e in (ext(url), ext(path)))
        if ue in (".pdf", ".html") and pe and ue != pe:
            warnings.append(f"{where}: URL is {ue} but path is {pe}")

    check_union_merged(errors)
    manifest = manifest_by_path()
    for dirpath, dirs, files in os.walk(SOURCES):
        rel_dir = os.path.relpath(dirpath, SOURCES)
        dirs[:] = [d for d in dirs if d != "_prior" and not (rel_dir == "." and d == "news")]
        for f in files:
            if f.endswith(".txt") or f.startswith("_") or f == "README.md":
                continue
            rel = os.path.normpath(os.path.join(rel_dir, f))
            if rel not in manifest:
                errors.append(f"sources/{rel}: archived file has no line in sources/_manifest.jsonl")

    for w in warnings:
        print("warn ", w)
    for e in errors:
        print("ERROR", e)
    print(f"{len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
