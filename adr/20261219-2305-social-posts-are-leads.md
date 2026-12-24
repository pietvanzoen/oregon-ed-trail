# Social media posts are leads, cited only when nothing else records the claim

Status: accepted (2026-12-19, PR #561)

## Context
The archive held one social media post, Rep. Ricki Ruiz's Nov. 19, 2026, Instagram caption, saved by hand. It
backed two `proposals.csv` rows, quotes and lines on three pages. Nothing watches social media, so posts reach the
archive only when someone happens to see one. `tools/fetch_sources.py` can't fetch Instagram, readers often meet a
login wall, and an edit or deletion goes unnoticed. No hearing, release or news record in the archive covered the
same proposal.

## Decision
A post is a lead: archive the hearing, release, letter or news report it points at, and cite that. An official's or
organization's own post may be cited only when no other venue records the claim, and is replaced once one does.
The maintainer also dropped the Ruiz post for now: the file, its manifest line and everything citing it were
removed, so the Sources page doesn't list it; both are in git history.

## Options weighed
- **No social sources at all**: every citation can be fetched and checked, but a decider's proposal made only on
  social media would be missing.
- **Keep as is**: no work, but no limit on when posts are used and no way to check them.
- **Leads first, posts as a last resort, replaced later** (chosen): keeps early signals from deciders while making
  clear the archive doesn't track social media. Costs a hand save and a later swap for each post used.

## Revisit when
Ruiz states the proposals on the record elsewhere (archive that and restore the rows), or the archive gains a way to
monitor officials' accounts.
