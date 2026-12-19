import unittest

from helpers import ArchiveTest


class CheckSources(ArchiveTest):
    def test_clean(self):
        r = self.run_tool("check_sources.py")
        assert r.returncode == 0 and "0 errors" in r.stdout, r.stdout

    def test_errors(self):
        self.write(
            "sources/_queue.csv",
            "https://www.opb.org/article/x/,gov/news_copy.html,News,,gov,\n"
            "https://www.oregon.gov/x.pdf,misc/x.pdf,Bad folder,,gov,\n",
            mode="a",
        )
        self.write("sources/gov/hand_added.pdf", "x")
        r = self.run_tool("check_sources.py")
        assert r.returncode == 1 and r.stdout.count("ERROR") == 3, r.stdout
        assert "news site" in r.stdout and "must start with" in r.stdout and "no line in" in r.stdout, r.stdout

    def test_union_merged_files(self):
        # merge=union keeps both sides' lines: a line kept twice, or a path's lines out of fetch order, fails
        with open(f"{self.root}/sources/_manifest.jsonl", encoding="utf-8") as f:
            first = f.readline()
        edited = first.replace('"path"', '"note": "edited", "path"')  # same path and fetch time, other fields differ
        older = '{"path": "gov/test_page.html", "url": "u", "fetched_at": "2000-01-01T00:00:00+00:00"}\n'
        self.write("sources/_manifest.jsonl", edited + older, mode="a")
        self.write(
            "sources/_versions_log.csv", "path,prior_copy,old_sha256,new_sha256,detected_at\na,b,c,d,e\na,b,x,y,z\n"
        )
        r = self.run_tool("check_sources.py")
        assert r.returncode == 1 and r.stdout.count("ERROR") == 3, r.stdout
        assert (
            "is also record 1" in r.stdout
            and "fetch order" in r.stdout
            and "_versions_log.csv:3: b is also logged on line 2" in r.stdout
        )


if __name__ == "__main__":
    unittest.main()
