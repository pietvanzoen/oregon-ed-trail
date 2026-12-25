#!/usr/bin/env python3
"""Say whether a workflow's scheduled run, GitHub's late backup, still has this evening's work to do.

    python3 tools/backup_run_due.py watch-sources.yml   # prints run=true or run=false, for $GITHUB_OUTPUT

An outside cron starts the evening workflows at 02:07 UTC by workflow_dispatch; GitHub's own schedule starts hours
late (adr/20261225-0740-evening-workflows-started-from-cloudflare.md). A started run counts even if it failed: a second full
pull in one evening would break the API's once-a-day limit.
"""

import json
import os
import subprocess
import sys
from datetime import UTC, datetime, timedelta

EVENING_STARTS = 2  # UTC hour


def due(now, last_start):
    """now and last_start (the last started run, or None) are aware UTC datetimes."""
    evening = now.replace(hour=EVENING_STARTS, minute=0, second=0, microsecond=0)
    if now < evening:
        evening -= timedelta(days=1)
    return last_start is None or last_start < evening


def main():
    # only workflow_dispatch runs count: a scheduled run may have skipped its work
    query = "event=workflow_dispatch&branch=main&per_page=1"
    path = f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/{sys.argv[1]}/runs?{query}"
    runs = json.loads(subprocess.check_output(["gh", "api", path], text=True))["workflow_runs"]
    run = due(datetime.now(UTC), datetime.fromisoformat(runs[0]["created_at"]) if runs else None)
    if run:
        print("::warning::No on-time run started this evening, so the backup is doing the work.", file=sys.stderr)
    print(f"run={str(run).lower()}")


if __name__ == "__main__":
    main()
