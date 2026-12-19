# Files that branches add rows to merge with `merge=union`, checked afterwards; the ADR index isn't hand-kept

Status: accepted (2026-12-19, PR pending)

## Context
Parallel threads keep hitting merge conflicts on the same few files, where each branch adds a row at the end. In the
merge commits still on branches (most PRs are squash-merged, so this undercounts), conflicts were resolved in
`analysis/updates.csv` 6 times, `sources/_manifest.jsonl` 3, `sources/_queue.csv` 2, `analysis/glossary.csv` 2 and
`adr/README.md` once; the ADR index table had also drifted (one record missing, headings that no longer matched).
Threads resolve conflicts with a local `git fetch origin main && git merge origin/main` (`fos-work-issue`
`steps/pr.md`); the fetch, watch and transcribe Actions use `git pull --rebase`.

## Decision
`.gitattributes` sets `merge=union` on `analysis/updates.csv`, `analysis/glossary.csv`, `sources/_queue.csv`,
`sources/_manifest.jsonl` and `sources/_versions_log.csv`. Where both sides changed the same lines, git keeps both
sides' lines (ours first) instead of stopping. The checks catch what that can get wrong. When both sides edit one
row, union keeps both versions, which differ, so the checks compare a key an edit leaves alone: an update's date,
PR, page and kind; a glossary term; a manifest record's path and fetch time; a versions-log row's prior copy. A
path's manifest records must also stay in fetch-time order (the last one is the current copy). One cost: a PR can't
add two What's new rows with the same date, page and kind. Duplicate queue paths and URLs were already errors.
`adr/README.md` drops its index table; `make adrs` lists the records.

Union merge only helps git run locally. Tested: `git merge` and `git rebase` both keep both lines once the branch
has this `.gitattributes`; a branch cut before it still conflicts on the merge that brings it in (git reads the
attribute from the branch being merged into). GitHub's merge button, "Update branch" and its "can be merged" check
ignore it ([community discussion 9288](https://github.com/orgs/community/discussions/9288)), and a conflicting PR
can't merge. So the `merge-main-into-prs` Action, after each push to main and hourly, merges main into every open
same-repo PR that GitHub marks as conflicting, with git, reruns the derive scripts, and pushes with the fetch bot's
deploy key (`20261121-1525-fetch-bot-pushes-with-deploy-key.md`; the key now also pushes PR branches) so the PR's
checks rerun. `fetch-sources` skips that merge commit, since main's own run fetches main's queue rows. A conflict
git can't resolve gets the `merge-conflict` label instead. Only conflicting PRs are touched: a merge-base change
dismisses an approval ([GitHub changelog,
2023-06-06](https://github.blog/changelog/2023-06-06-security-enhancements-to-required-approvals-on-pull-requests/)),
but a conflicting PR needs a new approval after any fix anyway.

## Options weighed
- **`merge=union` plus checks** (chosen): no tooling, works in every clone and Action; the checks turn the cases
  union gets wrong into a `make check` error. The Action covers GitHub's merge button.
- **Action merges main into every PR behind main**, not only conflicting ones: reruns CI and dismisses approvals on
  PRs that could merge as they are.
- **One file per row** (e.g. `analysis/updates/<date>-<pr>.csv`): no shared file to conflict on, anywhere; changes
  every reader of these files (site build, checks, the fetch bot, skills) for a problem a local merge now solves.
- **A custom merge driver** (sort and dedupe on merge): needs `git config` in each clone; cloud clones and Actions
  don't run setup, so it would silently not apply.
- **`analysis/timeline.md` too**: left out. No conflicts on it in the history, its rows are edited in place, and a
  row kept in both its old and new wording would pass the date-order check and show twice on the site.
- **ADR index generated into the README** by a script: the generated file still conflicts; the site doesn't publish
  ADRs, so there is no build to generate it in.

## Revisit when
A union merge puts a wrong row on main that the checks missed, GitHub starts honouring `merge=union` (then drop the
Action), or the Action's pushes keep colliding with
threads pushing to the same branch.
