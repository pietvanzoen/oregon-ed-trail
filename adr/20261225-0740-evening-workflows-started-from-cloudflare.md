# A Cloudflare cron starts the evening workflows; GitHub's schedule is the backup

Status: accepted (2026-12-24, asked for by the maintainer)

## Context
`watch-sources` and `olis-calendar` read the Legislature's API each evening, inside its window for full refreshes,
5 p.m. to 6 a.m. Pacific (`20261224-0819-olis-api-bill-tracking.md`). GitHub starts scheduled runs late: the last 12
`watch-sources` runs before this record (Dec. 12 to 23, 2026) started 3 to 20 hours after their time, four of them
more than 12 hours. From a 6 p.m. slot, a delay that long lands outside the window.

## Decision
- **On time:** a cron on a Cloudflare Worker the maintainer runs starts both workflows by `workflow_dispatch` at 02:07
  UTC (6:07 p.m. PST, 7:07 p.m. PDT). Its GitHub token reaches only this repository, with Actions read and write.
- **Backup:** both keep a GitHub schedule, moved two hours later. `tools/backup_run_due.py` lets a scheduled run do
  the work only when no started run has succeeded since 5 p.m. and the window is still open, so the full data isn't
  pulled twice in one evening. Until the Worker's change is deployed, the backup does the evening's work.
- **Left on GitHub's schedule alone:** the weekly source refresh, the daily site build and the hourly merge of `main`
  into PRs, whose timing matters less.

## Options weighed
- **GitHub's schedule alone:** nothing outside the repo, but starts hours late and can miss the window.
- **A Cloudflare cron with no backup:** simpler workflows, but an expired token would stop both without a sign here.
- **A Cloudflare cron plus the backup (chosen):** costs a second scheduler, a token to renew and a small check.
- **A scheduled Claude session that starts them:** runs on time too, but spends a session on one API call.

## Revisit when
GitHub's schedule becomes punctual, the backup often does the work (the Worker's token has probably expired), or
another workflow needs an exact start time.
