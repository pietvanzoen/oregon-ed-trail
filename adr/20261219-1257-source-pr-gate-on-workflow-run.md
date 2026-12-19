# The source PR gate runs on workflow_run, not pull_request_target

Status: accepted (2026-12-19, PR #TBD). Changes the trigger in
[20261218-1704-auto-merge-vetted-source-prs.md](20261218-1704-auto-merge-vetted-source-prs.md); the rest of that record stands.

## Context
Since Dec 2, 2026 GitHub blocks `pull_request_target` in public repositories unless an admin adds an Actions event
policy that allows it. Every `source-pr-gate` run after PR #518 ended `startup_failure` with no jobs.

## Decision
Labelling a PR reruns `check` (it listens for `labeled`). When `check` passes, `workflow_run` starts the gate from
main's copy of the workflow and tool, as `pull_request_target` did. A `find` job, with no environment, looks up the
open PR into `main` whose head is the checked commit and asks `tools/source_pr_gate.py --ready` whether to go on: the
label must be newer than the commit's arrival on the branch (its first workflow run there, or any later force-push).
The gate runs again on every passing check while the label is on, so to hold a PR the maintainer removes `vetted`
and turns off auto-merge. Because
`workflow_run` always runs on `main`, the environment's branch rule no longer limits the base branch; `find` does. Removing the label on a push moves to a `pull_request` job, which may run the PR's copy:
a PR that edits it fails the gate anyway, since the gate passes only files under `sources/`.

## Options weighed
- **Allow `pull_request_target` with an event policy**: no code change, but an admin setting we couldn't check from a
  session, and it lets any later workflow on `main` use the trigger.
- **`workflow_run` after `check`** (chosen): no setting; the gate waits for `check` (about a minute) and depends on
  `check` keeping its name and its `labeled` trigger.
- **`workflow_dispatch` from the vetting session**: cloud sessions can't reach the Actions API.

## Revisit when
`check` is renamed or stops listening for `labeled`, or GitHub restricts `workflow_run` the same way.
