# Two bumps of the plugin's version merge through a custom git merge driver

Status: accepted (2026-12-24, PR pending)

## Context
Every PR that changes the `fund-oregon-schools` plugin bumps `version` in its `plugin.json`, because claude.ai reloads
the plugin only when the version changes. Two open PRs that both bump it conflict on that line as soon as one merges
(PR #590 at 0.8.4 against main at 0.8.5, Dec. 24, 2026), and each needed a merge by hand. `merge=union` would keep both
version lines, which breaks the JSON.

## Decision
`.gitattributes` sends `plugin.json` to `tools/merge_plugin_version.py`. When both sides changed the version, it sets
a new one, a patch step above both (0.8.4 and 0.8.5 give 0.8.6); main's own version would leave claude.ai on the copy it
already has, without the PR's skill changes. It also steps above every version on an origin branch, so two PRs waiting
at once get different versions (0.8.6 and 0.8.7): with the same one, the second would merge cleanly and never reload.
Version numbers can therefore skip. git's normal merge does the rest of the file, so any other conflict still
stops. `make merge-driver` writes the one line of `git config` a driver needs. The `merge-main-into-prs` Action runs it,
and so do sessions, before merging main (`fos-work-issue` `steps/pr.md`).

`20261219-1305-union-merge-for-append-only-files.md` ruled out a custom driver for the append-only files because a clone
without the config silently skips it. That matters less here: git then stops on the conflict, as it did before.

Limits:
- GitHub's merge button, "Update branch" and conflict check ignore the driver, as they ignore union, so a PR shows as
  conflicting until the Action runs.
- Each merged plugin PR makes the other waiting ones conflict again (their version differs from main's new one), so the
  Action merges main into them again, which dismisses their approval. That is the cost of a new version for each.
- git reads the attribute from the branch being merged into, so a PR branch cut before this needs one more merge by hand.
- git calls a driver only when both sides' files differ from the base and from each other. Two PRs whose authors pick the
  same version by hand merge cleanly with no new version, so the second PR's skill changes don't reload until the next
  bump. That was already so.

## Options weighed
- **Merge driver** (chosen): a short script, and a clone without it is no worse off.
- **An Action bumps the version on main after each merge**: PRs would never touch the line, but pushes to main are
  protected.
- **Resolve it in the Action's shell script only**: no config in clones, but local merges would still stop, and the
  logic would have no test.
- **As it was**: a merge by hand for each pair of PRs.

## Revisit when
The same-bump case leaves a skill change unloaded (then a check that a PR changing the plugin has a higher version than
main), claude.ai reloads plugins without a version change, or GitHub honours custom drivers.
