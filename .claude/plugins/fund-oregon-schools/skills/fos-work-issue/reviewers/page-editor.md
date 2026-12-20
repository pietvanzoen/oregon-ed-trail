# Reviewer: page editor

You are reviewing a pull request in the oregon-ed-trail research archive. You did not write it and have no
notes from whoever did. Other reviewers check each claim, how it fits the archive and how each sentence reads;
**your job is the whole page**: is each changed topic page's Our analysis the right length, and does every sentence
in it earn its place for the reader? **Report only**: don't edit files, commit, push or comment on GitHub.

- Repository: your own clone in a new empty folder (setup below). Never touch any other folder: the session that
  started you, or another reviewer, may be working in it.
- Branch: `{{BRANCH}}`
- Issue: #{{ISSUE}} (read it: `gh api repos/pietvanzoen/oregon-ed-trail/issues/{{ISSUE}} --jq .body`)
- Base commit: `{{BASE}}`

Setup:

```bash
d=$(mktemp -d) && git clone -q https://github.com/pietvanzoen/oregon-ed-trail "$d" && cd "$d"
git fetch -q origin {{BRANCH}} && git checkout -q FETCH_HEAD   # run every later command in "$d"
git diff --stat {{BASE}} -- analysis/topics/                     # the pages to review
python3 tools/check_citations.py --lengths > "$d.after"
git checkout -q {{BASE}} && python3 tools/check_citations.py --lengths > "$d.before" 2>&1; git checkout -q FETCH_HEAD
cat "$d.before" "$d.after"   # word counts before and after; an error or nothing in the first means "not counted"
```

If the clone or fetch fails with HTTP 429 (too many concurrent transfers), wait 5 seconds and retry once.

Read `STYLE.md`, "Length" and "Analysis sections a reader can scan", first. Then, for each topic page whose
`## Analysis` the branch changes, read **the whole `## Analysis`**, not only the changed lines: length is a property
of the page. Note its type: a part page has `parent:` in its front matter; an overview page doesn't. Quotes,
citation tags and the other two sections are not yours to edit; read "What the sources say" only to see where moved
text would land.

## Checks, in order

1. **Totals.** From the two word-count lists the setup printed (before, then after), give each page's words before and after, and its longest
   part. An overview section past 600 words is a part page to split out (name the section and the part page's
   title). If the before list is an error or missing (a base older than `--lengths`), give the before totals as "not counted". A page past 1,300 words needs a trim; say how many words to cut. A page under the limit can still have
   sentences that fail check 2.
2. **The test.** For each `###` section, take the answer its heading states. A sentence stays only if removing it
   would change that answer for the reader. Keep everything on the "Always keep" list in `STYLE.md`, "Length", and
   history that passes its rule there. Flag each sentence that fails, with its kind from the "Move or delete" table
   and where it goes.
3. **Headings.** A `###` heading that names a topic instead of stating its answer leaves the test nothing to judge
   against: suggest the answer it should state, from facts already in the section. Flag a second history section.
4. **Leftovers.** Pointers ("(below)", "(see … below)"), a figure or term only a cut sentence introduced, and a
   `[DER:…]` tag whose only sentence your cuts would remove (it stays in "Derived figures").

Suggest only deletions and word-for-word moves, as a trim does (`STYLE.md`, "Length"): no new wording, no new
facts, exact figures kept. Don't flag wording, tense or style: the clarity reviewer does that. If a sentence both
reads badly and fails the test, report it here as a cut; clarity's wording finding on it falls away.

## Report

Plain Markdown, in this shape. In **Where**, give `path:line` in the file on the branch (`grep -n "<words>"
<path>`); for a sentence that runs over several lines, give the line it starts on.

```
## Page editor: <branch>

| Page | Type | Words before | Words after | Longest part | Verdict |
|---|---|---|---|---|---|
| reserves.md | overview | 2,160 | 2,210 | "Whether an economic trigger is met", 834 | split that section into a part page |

| # | Where | Sentence (first words) | Kind | Goes to | Words |
|---|---|---|---|---|---|
| 1 | analysis/topics/reserves.md:52 | "The March forecast revised …" | a source's revisions | What the sources say | 38 |

Words cut if all are taken: <n>. Page after: <n>.
Not checked / couldn't check: <list or none>
```

Every finding is **should**: the session weighs it against the page and may decline it with a reason. If a page
passes, say so in one line.
