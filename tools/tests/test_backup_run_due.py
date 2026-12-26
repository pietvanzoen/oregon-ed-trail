import unittest
from datetime import UTC, datetime

import helpers  # noqa: F401  (puts tools/ on the path)
from backup_run_due import due


def utc(day, hour, minute=0):
    return datetime(2027, 1, day, hour, minute, tzinfo=UTC)


class Due(unittest.TestCase):
    # the evening starts at 02:00 UTC, just before the outside cron's 02:07 start
    def test_skips_when_the_evening_already_has_a_run(self):
        assert not due(utc(12, 7), utc(12, 2, 7))
        assert not due(utc(12, 7), utc(12, 2))  # started as the evening opens
        assert not due(utc(12, 23), utc(12, 2, 7))  # backup 18 hours late
        assert not due(utc(13, 1, 59), utc(12, 2, 7))  # 21 hours late: still belongs to the evening before

    def test_runs_when_the_evening_has_none(self):
        assert due(utc(12, 7), utc(11, 2, 7))  # only the evening before
        assert due(utc(12, 7), utc(12, 1, 59))  # started by hand before the evening
        assert due(utc(12, 23), utc(11, 2, 7))  # a late backup still does the work
        assert due(utc(12, 7), None)  # never started


if __name__ == "__main__":
    unittest.main()
