#!/usr/bin/env python3
"""Git merge driver for the plugin's plugin.json: when both sides changed the version, set a new one above both.

Without it, every two PRs that bump the version conflict. The extra patch step makes claude.ai reload the plugin: under
main's version it would keep main's copy of the skills. The new version is one patch step above the highest on any
origin branch, so two open PRs don't get the same one: the second would then merge cleanly with no new version.
Everything else in the file merges as git normally would.

    git runs it as: python3 tools/merge_plugin_version.py %O %A %B %P   (base, ours, theirs, the file's path in the
    repo; the result goes in %A)

.gitattributes names the driver; `make merge-driver` sets it up in a clone.
Why: adr/20261224-2100-merge-driver-for-plugin-version.md
"""

import re
import subprocess
import sys

VERSION = re.compile(r'("version": ")(\d+)\.(\d+)\.(\d+)(")')


def parse_versions(text):
    return [tuple(int(n) for n in m[1:4]) for m in VERSION.findall(text)]


def set_next_version(texts, taken):
    """[base, ours, theirs] with one version in all three, so it can't conflict; unchanged unless both sides moved it.
    The version is one patch step above ours, theirs and every one in taken."""
    found = [parse_versions(t) for t in texts]
    if any(len(f) != 1 for f in found):
        return texts
    [base], [ours], [theirs] = found
    if base in (ours, theirs):
        return texts
    major, minor, patch = max(ours, theirs, *taken)
    return [VERSION.sub(rf"\g<1>{major}.{minor}.{patch + 1}\g<5>", t) for t in texts]


def read_origin_versions(path):
    """The versions of the file at path on every origin branch, as of this clone's last fetch or push."""
    # check=False: crashing here would leave our side in the file with no conflict markers; git's error still prints
    refs = ["git", "for-each-ref", f"--format=%(refname):{path}", "refs/remotes/origin"]
    names = subprocess.run(refs, check=False, stdout=subprocess.PIPE, text=True).stdout
    files = subprocess.run(["git", "cat-file", "--batch"], input=names, check=False, stdout=subprocess.PIPE, text=True)
    return parse_versions(files.stdout)


def main(base, ours, theirs, path):
    paths = [base, ours, theirs]
    texts = [open(p, encoding="utf-8", newline="").read() for p in paths]
    for p, text in zip(paths, set_next_version(texts, read_origin_versions(path)), strict=True):
        with open(p, "w", encoding="utf-8", newline="") as f:
            f.write(text)
    # git's own three-way merge does the rest; its exit code (how many conflicts are left) is what git expects back
    labels = ["-L", "ours", "-L", "base", "-L", "theirs"]
    return subprocess.run(["git", "merge-file", *labels, ours, base, theirs], check=False).returncode


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
