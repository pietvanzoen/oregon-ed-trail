#!/usr/bin/env python3
"""Say whether a workflow's scheduled run, GitHub's late backup, should still do this evening's work.

    python3 tools/backup_run_due.py watch-sources.yml   # prints run=true or run=false, for $GITHUB_OUTPUT

An outside cron starts the evening workflows on time by workflow_dispatch; GitHub's own schedule starts hours late
(adr/20261225-0740-evening-workflows-started-from-cloudflare.md). True only inside the Legislature API's window for
full refreshes, 5 p.m. to 6 a.m. Pacific, when no started run has succeeded since the window opened.
"""

import json
import os
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

PACIFIC = ZoneInfo("America/Los_Angeles")
OPENS, CLOSES = 17, 6


def due(now, last_start):
    """now and last_start (the last successful started run, or None) are aware datetimes."""
    now = now.astimezone(PACIFIC)
    if CLOSES <= now.hour < OPENS:
        return False
    evening = now if now.hour >= OPENS else now - timedelta(days=1)
    opened = evening.replace(hour=OPENS, minute=0, second=0, microsecond=0)
    return last_start is None or last_start < opened


def main():
    # only workflow_dispatch runs count: a backup run that skipped its work also ends in success
    path = f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/{sys.argv[1]}/runs"
    out = subprocess.check_output(["gh", "api", f"{path}?event=workflow_dispatch&status=success&per_page=1"], text=True)
    runs = json.loads(out)["workflow_runs"]
    last_start = datetime.fromisoformat(runs[0]["created_at"]) if runs else None
    print(f"run={str(due(datetime.now(UTC), last_start)).lower()}")


if __name__ == "__main__":
    main()
