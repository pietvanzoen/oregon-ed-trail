#!/usr/bin/env python3
"""Git merge driver for the plugin's plugin.json: when both sides changed the version, set the higher one plus one patch.

Without it, every two PRs that bump the version conflict. The extra patch step makes claude.ai reload the plugin: under
main's version it would keep main's copy of the skills. Everything else in the file merges as git normally would.

    git runs it as: python3 tools/merge_plugin_version.py %O %A %B   (base, ours, theirs; the result goes in %A)

.gitattributes names the driver; `make merge-driver` sets it up in a clone.
Why: adr/20261224-2100-merge-driver-for-plugin-version.md
"""

import re
import subprocess
import sys

VERSION = re.compile(r'("version": ")(\d+)\.(\d+)\.(\d+)(")')


def set_next_version(texts):
    """[base, ours, theirs] with one version in all three, so it can't conflict; unchanged unless both sides moved it."""
    found = [VERSION.findall(t) for t in texts]
    if any(len(f) != 1 for f in found):
        return texts
    base, ours, theirs = (tuple(int(n) for n in f[0][1:4]) for f in found)
    if base in (ours, theirs):
        return texts
    major, minor, patch = max(ours, theirs)
    return [VERSION.sub(rf"\g<1>{major}.{minor}.{patch + 1}\g<5>", t) for t in texts]


def main(base, ours, theirs):
    paths = [base, ours, theirs]
    texts = [open(p, encoding="utf-8", newline="").read() for p in paths]
    for path, text in zip(paths, set_next_version(texts), strict=True):
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(text)
    # git's own three-way merge does the rest; its exit code (how many conflicts are left) is what git expects back
    labels = ["-L", "ours", "-L", "base", "-L", "theirs"]
    return subprocess.run(["git", "merge-file", *labels, ours, base, theirs], check=False).returncode


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
