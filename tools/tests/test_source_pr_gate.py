import contextlib
import io
import json
import os
import tempfile
import unittest

import helpers  # noqa: F401  (puts tools/ on sys.path)
from source_pr_gate import not_ready, ready_main, reasons

REPO = {"full_name": "o/r"}
OK_URL = "https://www.oregon.gov/ode/x.pdf"


def pr(*labels, head="o/r", changed_files=None):
    return {
        "labels": [{"name": n} for n in labels],
        "head": {"repo": {"full_name": head}},
        "base": {"repo": REPO},
        "changed_files": changed_files,
    }


def manifest(path, url=OK_URL, final_url=None):
    line = json.dumps({"path": path, "url": url, "final_url": final_url or url, "sha256": "x"})
    return {
        "filename": "sources/_manifest.jsonl",
        "status": "modified",
        "deletions": 0,
        "patch": f"@@ -1 +1,2 @@\n a\n+{line}",
    }


def added(path):
    return {"filename": f"sources/{path}", "status": "added", "deletions": 0, "patch": "@@ +1 @@\n+x"}


def queue(row, deletions=0):
    return {
        "filename": "sources/_queue.csv",
        "status": "modified",
        "deletions": deletions,
        "patch": f"@@ -1 +1,2 @@\n url,path\n+{row}",
    }


def good():
    return [added("ode/x.pdf"), added("ode/x.pdf.txt"), manifest("ode/x.pdf"), queue(f"{OK_URL},ode/x.pdf,X,2026,ode,")]


class Gate(unittest.TestCase):
    def test_vetted_source_only_pr_passes(self):
        assert reasons(pr("vetted", changed_files=4), good()) == []

    def test_files_list_cut_short(self):
        assert reasons(pr("vetted", changed_files=3001), good()) == ["GitHub listed 4 of 3001 changed files"]

    def test_added_file_without_manifest_line(self):
        files = [*good(), added("gov/memo.pdf")]
        assert reasons(pr("vetted"), files) == ["sources/gov/memo.pdf: no manifest line on this branch"]

    def test_text_or_other_file_without_its_document(self):
        files = [
            *good(),
            added("ode/x.pdf.ocr.txt"),
            added("gov/memo.txt"),
            added("gov/README.md"),
            added("gov/_notes.csv"),
        ]
        assert reasons(pr("vetted"), files) == [
            "sources/gov/memo.txt: no manifest line on this branch",
            "sources/gov/README.md: no manifest line on this branch",
            "sources/gov/_notes.csv: no manifest line on this branch",
        ]

    def test_redirect_to_unofficial_host(self):
        files = [added("ode/x.pdf"), manifest("ode/x.pdf", final_url="https://example.com/x.pdf")]
        assert reasons(pr("vetted"), files) == ["manifest ode/x.pdf: example.com isn't a known official host"]

    def test_labels(self):
        assert reasons(pr(), good()) == ["no vetted label"]
        assert reasons(pr("vetted", "needs-judgement"), good()) == ["labelled needs-judgement"]
        assert reasons(pr("vetted", "needs-human"), good()) == ["labelled needs-human"]

    def test_fork(self):
        assert reasons(pr("vetted", head="x/r"), good()) == ["head branch is in another repository"]

    def test_file_outside_sources(self):
        files = [*good(), {"filename": "tools/x.py", "status": "added", "deletions": 0, "patch": "+x"}]
        assert reasons(pr("vetted"), files) == ["tools/x.py: outside sources/"]

    def test_changed_or_removed_file(self):
        files = [
            *good(),
            {**added("ode/old.pdf"), "status": "modified"},
            {**added("ode/gone.pdf"), "status": "removed"},
        ]
        assert reasons(pr("vetted"), files) == [
            "sources/ode/old.pdf: modified, not added",
            "sources/ode/gone.pdf: removed, not added",
        ]

    def test_prior_versions_log_and_orgs(self):
        files = [
            *good(),
            added("ode/_prior/x.2026-12-01.pdf"),
            {**added("_versions_log.csv"), "status": "modified"},
            added("orgs/oea/x.pdf"),
            manifest("orgs/oea/x.pdf"),
        ]
        assert reasons(pr("vetted"), files) == [
            "sources/ode/_prior/x.2026-12-01.pdf: a replaced document's old copy",
            "sources/_versions_log.csv: modified, not added",
            "sources/orgs/oea/x.pdf: an organisation's document",
            "manifest orgs/oea/x.pdf: an organisation's document",
        ]

    def test_queue_and_manifest_only_gain_lines(self):
        files = [added("ode/x.pdf"), manifest("ode/x.pdf"), queue(f"{OK_URL},ode/x.pdf,X,2026,ode,", deletions=1)]
        assert reasons(pr("vetted"), files) == ["sources/_queue.csv: removes lines"]

    def test_missing_patch_fails_closed(self):
        files = [added("ode/x.pdf"), {**manifest("ode/x.pdf"), "patch": None}]
        assert reasons(pr("vetted"), files) == [
            "sources/_manifest.jsonl: GitHub sent no diff",
            "sources/ode/x.pdf: no manifest line on this branch",
        ]

    def test_unofficial_and_news_hosts(self):
        files = [
            added("ode/x.xlsx"),
            manifest("ode/x.xlsx", "https://odemail-my.sharepoint.com/x.xlsx"),
            added("gov/y.html"),
            manifest("gov/y.html", "https://www.opb.org/article/y/"),
        ]
        assert reasons(pr("vetted"), files) == [
            "manifest ode/x.xlsx: odemail-my.sharepoint.com isn't a known official host",
            "manifest gov/y.html: www.opb.org isn't a known official host",
        ]

    def test_queue_row_not_fetched_on_the_branch(self):
        files = [*good(), queue("https://www.oregon.gov/z.pdf,ode/z.pdf,Z,2026,ode,")]
        assert reasons(pr("vetted"), files) == ["queue row ode/z.pdf: not fetched on this branch"]


SHA = "abc"


def open_pr(*labels, base="main", sha=SHA):
    return {"labels": [{"name": n} for n in labels], "base": {"ref": base}, "head": {"sha": sha, "ref": "claude/x"}}


def labelled(at, name="vetted"):
    return {"event": "labeled", "label": {"name": name}, "created_at": at}


RUNS = [
    {"created_at": "2026-12-19T10:00:00Z", "head_branch": "claude/x"},
    {"created_at": "2026-12-19T10:05:00Z", "head_branch": "claude/x"},
    {"created_at": "2026-12-19T08:00:00Z", "head_branch": "claude/other"},  # the same commit on another branch
]


class Ready(unittest.TestCase):
    def test_labelled_after_push(self):
        assert not_ready(open_pr("vetted"), [labelled("2026-12-19T10:01:00Z")], RUNS, SHA, "main") is None

    def test_skips(self):
        t = [labelled("2026-12-19T10:01:00Z")]
        assert not_ready(open_pr("vetted", base="claude/a"), t, RUNS, SHA, "main") == "base is claude/a, not main"
        assert not_ready(open_pr("vetted", sha="new"), t, RUNS, SHA, "main") == "abc isn't the PR's head commit"
        assert not_ready(open_pr(), t, RUNS, SHA, "main") == "not labelled vetted"
        assert not_ready(open_pr("vetted"), [], RUNS, SHA, "main") == "labelled before abc was pushed"
        assert not_ready(open_pr("vetted"), t, [], SHA, "main") == "labelled before abc was pushed"

    def test_label_newer_than_the_commit_on_another_branch_only(self):
        t = [labelled("2026-12-19T09:00:00Z")]
        assert not_ready(open_pr("vetted"), t, RUNS, SHA, "main") == "labelled before abc was pushed"

    def test_label_older_than_push(self):
        t = [labelled("2026-12-19T09:00:00Z"), labelled("2026-12-19T09:30:00Z", "needs-judgement")]
        assert not_ready(open_pr("vetted"), t, RUNS, SHA, "main") == "labelled before abc was pushed"

    def test_any_later_force_push(self):
        t = [
            labelled("2026-12-19T10:01:00Z"),
            {"event": "head_ref_force_pushed", "commit_id": None, "created_at": "2026-12-19T11:00:00Z"},
        ]
        assert not_ready(open_pr("vetted"), t, RUNS, SHA, "main") == "labelled before abc was pushed"
        t.append(labelled("2026-12-19T11:02:00Z"))
        assert not_ready(open_pr("vetted"), t, RUNS, SHA, "main") is None

    def test_ready_main_prints_ready(self):
        with tempfile.TemporaryDirectory() as d:
            paths = []
            for n, data in enumerate([open_pr("vetted"), [labelled("2026-12-19T10:01:00Z")], RUNS]):
                paths.append(os.path.join(d, f"{n}.json"))
                with open(paths[-1], "w") as f:
                    json.dump(data, f)
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                assert ready_main(SHA, "main", *paths) == 0
        assert out.getvalue() == "ready\n"


if __name__ == "__main__":
    unittest.main()
