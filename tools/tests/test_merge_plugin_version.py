import os
import shutil
import subprocess
import sys
import tempfile
import unittest

from helpers import TOOLS
from merge_plugin_version import set_next_version

ROOT = os.path.dirname(TOOLS)
# No GIT_* from a hook (GIT_DIR would point these commands at the real repo) and no personal git settings.
ENV = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")} | {"GIT_CONFIG_GLOBAL": os.devnull}
PLUGIN = ".claude/plugins/fund-oregon-schools/.claude-plugin/plugin.json"


def plugin(version, description="Skills"):
    return f'{{\n  "name": "fos",\n  "version": "{version}",\n  "description": "{description}"\n}}\n'


class SetNextVersion(unittest.TestCase):
    def check(self, base, ours, theirs, want, taken=()):
        assert set_next_version([plugin(v) for v in (base, ours, theirs)], taken) == [plugin(v) for v in want]

    def test_both_sides_bumped(self):
        self.check("0.8.3", "0.8.4", "0.8.5", ["0.8.6"] * 3)
        self.check("0.8.3", "0.8.5", "0.8.4", ["0.8.6"] * 3)
        self.check("0.8.3", "0.8.4", "0.8.4", ["0.8.5"] * 3)  # the same bump twice still needs a new version
        self.check("0.8.8", "0.8.9", "0.8.10", ["0.8.11"] * 3)  # numbers, not text: 10 is higher than 9
        self.check("0.8.3", "0.9.0", "0.8.7", ["0.9.1"] * 3)

    def test_skips_versions_on_other_branches(self):
        self.check("0.8.3", "0.8.4", "0.8.5", ["0.8.8"] * 3, taken=[(0, 8, 2), (0, 8, 7)])

    def test_left_alone(self):
        self.check("0.8.3", "0.8.3", "0.8.4", ["0.8.3", "0.8.3", "0.8.4"])  # one side bumped: git takes the bump
        self.check("0.8.3", "0.8.4-beta", "0.8.5", ["0.8.3", "0.8.4-beta", "0.8.5"])  # not a plain x.y.z
        assert set_next_version(["", plugin("0.8.4"), plugin("0.8.5")], []) == ["", plugin("0.8.4"), plugin("0.8.5")]


class GitMerge(unittest.TestCase):
    """A real `git merge` in a throwaway repo, with this repo's .gitattributes, Makefile and script."""

    def setUp(self):
        self.root = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.root)
        for path in (".gitattributes", "Makefile", "tools/merge_plugin_version.py"):
            os.makedirs(os.path.dirname(os.path.join(self.root, path)), exist_ok=True)
            shutil.copy(os.path.join(ROOT, path), os.path.join(self.root, path))
        os.makedirs(os.path.dirname(os.path.join(self.root, PLUGIN)))
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.name", "t")
        self.git("config", "user.email", "t@example.com")
        subprocess.run(["make", "-s", "merge-driver"], cwd=self.root, env=ENV, check=True)

    def git(self, *args, check=True):
        r = subprocess.run(["git", *args], cwd=self.root, env=ENV, check=check, capture_output=True, text=True)
        return r.returncode

    def commit(self, text):
        with open(os.path.join(self.root, PLUGIN), "w", encoding="utf-8") as f:
            f.write(text)
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "x")

    def merge(self, base, ours, theirs):
        """Merge main (theirs) into a branch (ours); return git's exit code and the merged file."""
        self.commit(base)
        self.git("checkout", "-q", "-b", "pr")
        self.commit(ours)
        self.git("checkout", "-q", "main")
        self.commit(theirs)
        self.git("checkout", "-q", "pr")
        code = self.git("merge", "-q", "--no-edit", "main", check=False)
        return code, self.read()

    def read(self):
        with open(os.path.join(self.root, PLUGIN), encoding="utf-8") as f:
            return f.read()

    def test_version_conflict_resolves(self):
        got = self.merge(plugin("0.8.3"), plugin("0.8.4"), plugin("0.8.5", "New skills"))
        assert got == (0, plugin("0.8.6", "New skills")), got

    def test_merges_when_origin_cannot_be_read(self):
        shutil.rmtree(os.path.join(self.root, ".git"))  # every git command that needs a repo now fails
        for name, version in (("base", "0.8.3"), ("ours", "0.8.4"), ("theirs", "0.8.5")):
            with open(os.path.join(self.root, name), "w", encoding="utf-8") as f:
                f.write(plugin(version))
        script = [sys.executable, "tools/merge_plugin_version.py", "base", "ours", "theirs", PLUGIN]
        assert subprocess.run(script, cwd=self.root, env=ENV, check=False, capture_output=True).returncode == 0
        with open(os.path.join(self.root, "ours"), encoding="utf-8") as f:
            assert f.read() == plugin("0.8.6")

    def test_two_waiting_prs_get_different_versions(self):
        self.commit(plugin("0.8.3"))
        for pr in ("a", "b"):
            self.git("checkout", "-q", "-b", pr, "main")
            self.commit(plugin("0.8.4"))
            self.git("update-ref", f"refs/remotes/origin/{pr}", pr)
        self.git("checkout", "-q", "main")
        self.commit(plugin("0.8.5"))
        got = []
        for pr in ("a", "b"):  # what the merge-main-into-prs Action does; its push updates origin/<branch>
            self.git("checkout", "-q", pr)
            self.git("merge", "-q", "--no-edit", "main")
            self.git("update-ref", f"refs/remotes/origin/{pr}", pr)
            got.append(self.read())
        assert got == [plugin("0.8.6"), plugin("0.8.7")], got

    def test_other_conflict_stays(self):
        code, text = self.merge(plugin("0.8.3"), plugin("0.8.4", "Mine"), plugin("0.8.5", "Theirs"))
        assert code == 1, code
        assert '"version": "0.8.6"' in text, text
        assert "<<<<<<< ours" in text, text
        assert '"Mine"' in text, text
        assert '"Theirs"' in text, text


if __name__ == "__main__":
    unittest.main()
