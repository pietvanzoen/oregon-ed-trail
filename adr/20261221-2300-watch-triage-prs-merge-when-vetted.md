# The watch-triage run's sources PRs merge on their own once vetted

Status: accepted (2026-12-21, PR #576). Replaces the "never merges" part of
[20261206-0527-watch-digest-triaged-by-an-unattended-weekly-session.md](20261206-0527-watch-digest-triaged-by-an-unattended-weekly-session.md)
and the watch-triage exception in [20261218-1704-auto-merge-vetted-source-prs.md](20261218-1704-auto-merge-vetted-source-prs.md)

## Context
Watch-triage PRs waited for the maintainer because nobody else checked the unattended run's vetting. Since then the
repo gained a vetting agent that reads each document without the finder's notes, and `source-pr-gate`, which merges
only new files from official hosts. Sources PRs from every other thread already merge that way.

## Decision
The watch-triage run starts the vetting agent on its sources PR and adds `vetted` when every document passes. A run
that can't start the agent doesn't label its own vetting. A Question, or a PR the gate refuses, waits for the maintainer.

## Options weighed
- **Label when the vetting agent passes every document** (chosen): one rule for all sources PRs. The cost: documents
  picked by an unattended run reach `main`, where `sources/` is never edited, before the maintainer sees them.
- **Keep waiting for the maintainer**: a person sees each document first, but every weekly PR needs a click.
- **Label on the run's own vetting**: no extra agent, but the finder would be judging its own finds.

## Revisit when
An off-topic or wrong document from a watch-triage PR merges through the gate.
