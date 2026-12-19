# Architecture decision records (ADRs)

Why the archive works the way it does, when there was a real choice: the options weighed, what was picked, and
when to look again. PR descriptions say *what* changed; CLAUDE.md and RUNBOOK say *what to do*; these say *why*,
including choices **not** to do something, so a later session doesn't redo work that was ruled out.

- **Read** the relevant records before changing `tools/`, the workflows, or how `sources/` is stored.
- **Add** one when you weighed options and picked one, especially when you decided not to act. Routine changes
  need no record.
- **Revisiting** a decision: write a new record that supersedes the old one, and add a link to it by file name to
  the old one's status line, e.g. `Superseded by [20261201-0930-new-slug.md](20261201-0930-new-slug.md)`. Don't
  rewrite history.

One file per decision, `YYYYMMDD-HHMM-short-slug.md`, named by the UTC time you create it (`date -u +%Y%m%d-%H%M`),
so two sessions writing records at once can't pick the same name. Refer to a record by its file name, not a number.
Template:

```markdown
# <Decision, stated as what we do>

Status: accepted (YYYY-MM-DD, PR #N)

## Context
Two or three lines: the problem and the facts that shaped the choice.

## Decision
What we do, in a sentence or two.

## Options weighed
- **<Option>**: what it gives, what it costs. (Mark the chosen one.)

## Revisit when
The concrete signal that should reopen this.
```

## Index

There is no hand-kept index: two PRs adding a record at once would both edit it and conflict. File names sort by
date and their slugs name the decision, so the folder listing is the index; `make adrs` lists every record with its
heading and marks the superseded ones. Why: [20261219-1305-union-merge-for-append-only-files.md](20261219-1305-union-merge-for-append-only-files.md).
