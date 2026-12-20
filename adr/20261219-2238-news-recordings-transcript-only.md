# A news outlet's recording keeps only its transcript, not the audio

Status: accepted (2026-12-19, PR #560)

## Context
`gov/video/2026-11-06_kotek-press-conference.webm` was saved from a YouTube video embedded on KATU's story. The
channel is KATU News, so the recording is KATU's, not the Governor's office's. `.claude/rules/sources.md` rule 6
keeps news to metadata, summaries and short quotes, and `LICENSE-content.md` says the same. The Governor's
words can still be checked against the transcript and the video's URL in the manifest.

## Decision
When a recording comes from a news outlet's channel, archive the machine transcript and a manifest line (with
`channel`), not the audio. The KATU audio was removed from `sources/`; it stays in git history.

## Options weighed
- **Keep the audio**: quotes can be checked by ear without YouTube, but it is a full copy of a station's
  recording, against rule 6, and YouTube's terms bar downloads.
- **Transcript only** (chosen): the archive stays within its own news rule; checking a quote means playing the
  video at the manifest's URL, which can be taken down.
- **Rewrite git history to purge the file**: removes every copy, but needs a force-push to `main` and breaks
  every clone, for a file nobody has asked us to remove.

## Revisit when
The station asks for the file to be purged from history, or a quote matters enough that the video's removal from
YouTube would leave it unverifiable (then look for the Governor's office's own recording).
