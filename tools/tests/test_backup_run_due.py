import unittest
from datetime import UTC, datetime

import helpers  # noqa: F401  (puts tools/ on the path)
from backup_run_due import due


def utc(day, hour, minute=0, month=1):
    return datetime(2027, month, day, hour, minute, tzinfo=UTC)


class Due(unittest.TestCase):
    # Pacific is 8 hours behind UTC in January and 7 in July, so the window (5 p.m.-6 a.m.) is 01:00-14:00 and 00:00-13:00 UTC
    def test_skips_when_the_evening_already_has_a_run(self):
        assert not due(utc(12, 7), utc(12, 2, 7))  # 11 p.m., started at 6:07 p.m.
        assert not due(utc(12, 13, 59), utc(12, 1))  # 5:59 a.m., started at 5 p.m. exactly

    def test_runs_when_the_last_run_was_before_this_evening(self):
        assert due(utc(12, 7), utc(11, 2, 7))  # last evening's run
        assert due(utc(12, 7), utc(12, 0, 59))  # started by hand at 4:59 p.m., before the window
        assert due(utc(12, 7), None)  # never

    def test_never_runs_outside_the_window(self):
        assert not due(utc(12, 14), None)  # 6 a.m.
        assert not due(utc(12, 0, 59), None)  # 4:59 p.m.
        assert due(utc(12, 1), None)  # 5 p.m.

    def test_follows_daylight_time(self):
        assert due(utc(12, 0, month=7), None)  # 5 p.m. PDT
        assert not due(utc(12, 13, month=7), None)  # 6 a.m. PDT


if __name__ == "__main__":
    unittest.main()
