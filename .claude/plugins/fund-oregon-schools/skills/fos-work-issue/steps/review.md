# Work a research issue: steps 6 (from `SKILL.md`, next to this folder)

## 6. Independent review

### First: the page editor

When the branch changes a topic's `## Analysis` (`git diff --stat origin/main -- analysis/topics/`), first start the
**page editor**, `reviewers/page-editor.md`, as a fresh agent on the Fable model (the Agent tool's `model: fable`),
filled in as below. If the session can't choose a model, run it on the session's model and name that model in the
PR's Review section. It reads each changed page whole and says what to cut or move so the page meets `STYLE.md`,
"Length", and names anything the opening lacks (`STYLE.md`, "A topic page's opening") or a status section lacks
(`STYLE.md`, "Status sections"). Its findings are all **should**: take the cuts you agree with (deletions and
word-for-word moves only) and record why for each one you decline. A missing part is new text, not a cut:

- **The opening lacks a part:** write it in this PR, a trim included. On a trim, use only documents already archived,
  and list the new sentences apart from the cuts (`steps/pr.md`). If no source states it, list it under **Moved out**
  with a follow-up issue. If you wrote sentences, start one fresh page editor before the three reviewers, with this line
  added to its prompt: "Do only the cold read and check 6, and report only its two tables." If it still can't tell,
  fix the opening once more, don't start a third, and say so in the PR's Review section.
- **A page question from the issue isn't answered:** handle it as `steps/analysis.md` says for a question that doesn't
  belong or can't be answered; otherwise write the section. On a trim, it goes to a follow-up issue.
- **The opening gives a different takeaway from the issue's:** if the evidence supports the planned one, rewrite the
  opening; on a trim, count it as a part the opening lacks (above). If the evidence points elsewhere, keep the page's
  takeaway and say why in the PR.
- **A status section lacks a part:** on a research PR, write it. On a trim PR, ask the maintainer whether to write it
  now or later; with no one to ask, list it under **Moved out** with a follow-up issue and in the **Needs you** line
  (`steps/pr.md`).

The three reviewers check any new text. The page editor otherwise runs once, before the others, so they review the
trimmed page; it doesn't rerun in rounds 2 and 3. A background worker that can't start agents hands it to its session
with the others (below).

### When the maintainer reads the text first

Sometimes the maintainer goes through a page's text in the session before the review round. For a new page or a large
rewrite (most of its Our analysis), run the page editor and handle its findings **before** asking them to read, so they
don't spend their read on sentences to cut. The three reviewers wait until the maintainer says the text reads right,
then review everything changed since. Don't run any reviewer after each edit the maintainer asks for. The page editor
doesn't run again for this round, unless their edits rewrote most of the page. Why:
`adr/20261230-1531-page-editor-before-the-maintainer-reads.md`.

### Then: the three reviewers

Start **all three** reviewers (four when a visual changed) at the same time as fresh agents (not forks: they mustn't see your reasoning). Give each
one only:

- the prompt in `.claude/plugins/fund-oregon-schools/skills/fos-work-issue/reviewers/<name>.md`, filled in with the branch name, the issue
  number and the base commit (`git merge-base origin/main HEAD`)
- nothing else: not your notes, not what you think is shaky, not your own summary of the changes

Reviewers:
- `fact-check.md` — every claim, quote and number against its cited page; derived figures against their method;
  wrong-section findings; scope (do the ticked items really do what the issue asked)
- `consistency-fairness.md` — conflicts with the rest of the archive, superseded figures left behind, framing,
  labelling of estimates and advocacy numbers, wrong-section findings, fairness to named officials, copyright,
  privacy
- `clarity.md` — how the changed reader-facing text reads: paraphrase test against the source, weight and tense,
  scale and baseline for numbers, answer first, clear references, house style (`STYLE.md`); what stays on the page
  is the page editor's
- `visuals.md`, **only when the branch adds or changes a file in `analysis/visuals/`** — the rendered chart or
  diagram at desktop and phone widths: right kind for the question, honest scale, takeaway title (a process title for flow and steps), order, labels,
  colour, agreement with the page. It runs in every round with the others; the rounds below treat it the same way.

If the branch also changes code (a derive script, a tool, the site; `CLAUDE.md` rule 14), also run the two code
reviewers from `fos-work-enhancement` step 5 in round 1, and handle and rerun them as that step says.

If you can't start fresh agents, don't skip the review and don't review your own work in their place.
- **You're a background worker another session started** (background workers can't start agents): open the PR
  with "Reviewers pending: run by the session that started this one" at the top of its Review section, don't add
  `needs-human` for that alone, and put the branch, issue number and base commit in your final report. That
  session fills in the reviewer prompts as above, runs the reviewers on your branch, handles the findings
  as below and updates the PR. So a session that hands an issue to a background worker plans to run its reviewers.
- **No session started you** (a scheduled run without the tool): say "reviewers not run" at the top of the
  Review section and add `needs-human`.

The PR doesn't merge until every review has run.

They report only. For each finding:

1. Check it against the source yourself. Reviewers can be wrong.
2. If it's right, fix it. If it's wrong, record why in one line.
   If two findings pull in opposite directions (one calls a sentence inference, another says it's unclear
   without it), settle it with the source, e.g. cite the page that states it, rather than dropping the claim (a
   November 2025 report named as a committee's was flagged as inference; the fix was a citation to its cover page).
3. Reviews run in up to three rounds, so no substantive fix goes out checked only by you:
   - **Round 1:** every reviewer above, on all of the branch's changes.
   - **Round 2:** after substantive fixes (a changed claim, figure, citation or framing; not typo-level), rerun only
     the reviewers whose findings led to those fixes, each limited to the lines changed since its last review
     (list their file:line and the commit in the prompt). A reviewer whose findings needed no substantive fix
     doesn't rerun.
   - **Round 3:** the same again, if round 2's findings led to more substantive fixes: only those reviewers, only
     the lines changed since round 2.
   - If round 3 still finds substantive problems, fix what you can, list the rest in the PR's Review section and add
     `needs-human`; don't start a fourth round.
4. A sentence reworded for clarity can change what it claims. If clarity fixes reword any sentence that states a
   fact, include `fact-check.md` in the next round for those sentences (list their file:line in the prompt), even
   if the fact-checker raised nothing on them.

## The reviewers' smoke test

The three text reviewers (fact-check, consistency-fairness, clarity) have a smoke test; the page editor, visuals and code reviewers have none yet. It uses a fictional source and topic pages with planted errors and clean controls,
scored against an answer key. It lives in the maintainer's Claude Project "Oregon Ed Trail", under
`claude/reviewer-smoke-test/`, not in this repo, because the reviewers read the repo. Rerun it after any change to
the reviewer prompts, the rules they check against (`.claude/rules/`, `STYLE.md`) or the model they run on. Its
README says how, and `results.md` there holds each run.
