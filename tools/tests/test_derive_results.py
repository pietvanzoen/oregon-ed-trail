"""Expected values are worked out by hand from the fixture below, not copied from the script's output."""

import os
import subprocess
import sys
import unittest

from helpers import TOOLS, ArchiveTest

ROWS = """graduation_2014_15,70.0
graduation_2018_19,75.5
graduation_2024_25,80.4
attendance_2018_19,80.0
attendance_2022_23,60.0
attendance_2025_26,65.2
grade3_ela_2018_19,45.0
grade3_ela_2024_25,40.0
grade3_ela_2025_26,40.3
grade8_math_2014_15,42.9
grade8_math_2018_19,38.3
grade8_math_2024_25,29.0
grade8_math_2025_26,30.0
all_grades_ela_2018_19,53.0
all_grades_ela_2025_26,44.0
all_grades_math_2018_19,39.4
all_grades_math_2025_26,32.9
naep_grade4_reading_or_2015,220
naep_grade4_reading_or_2024,207
naep_grade4_reading_us_2015,221
naep_grade4_reading_us_2024,214
naep_grade8_reading_or_2015,268
naep_grade8_reading_or_2024,255
naep_grade8_reading_us_2015,264
naep_grade8_reading_us_2024,257
naep_grade4_math_or_2015,240
naep_grade4_math_or_2024,230
naep_grade4_math_us_2015,241
naep_grade4_math_us_2024,238
naep_grade8_math_or_2015,280
naep_grade8_math_or_2024,268
naep_grade8_math_us_2015,281
naep_grade8_math_us_2024,275
"""


class DeriveResults(ArchiveTest):
    fetch = False

    def test_values(self):
        self.write("analysis/data/student_results.csv", "id,value\n" + ROWS)
        rows = self.derive("results")
        assert {k: r["value"] for k, r in rows.items()} == {
            "graduation_rise_2014_15_to_2018_19": 5.5,  # 75.5 - 70.0
            "graduation_rise_2014_15_to_2024_25": 10.4,  # 80.4 - 70.0
            "graduation_rise_2018_19_to_2024_25": 4.9,  # 80.4 - 75.5
            "attendance_fall_2018_19_to_2025_26": 14.8,  # 80.0 - 65.2
            "attendance_rise_2022_23_to_2025_26": 5.2,  # 65.2 - 60.0
            "grade3_ela_fall_2018_19_to_2025_26": 4.7,  # 45.0 - 40.3
            "grade3_ela_rise_2024_25_to_2025_26": 0.3,  # 40.3 - 40.0
            "grade8_math_fall_2014_15_to_2018_19": 4.6,  # 42.9 - 38.3
            "grade8_math_fall_2018_19_to_2025_26": 8.3,  # 38.3 - 30.0
            "grade8_math_rise_2024_25_to_2025_26": 1.0,  # 30.0 - 29.0
            "all_grades_ela_fall_2018_19_to_2025_26": 9.0,  # 53.0 - 44.0
            "all_grades_math_fall_2018_19_to_2025_26": 6.5,  # 39.4 - 32.9
            "naep_grade4_reading_or_fall_2015_to_2024": 13.0,  # 220 - 207
            "naep_grade4_reading_us_fall_2015_to_2024": 7.0,  # 221 - 214
            "naep_grade8_reading_or_fall_2015_to_2024": 13.0,  # 268 - 255
            "naep_grade8_reading_us_fall_2015_to_2024": 7.0,  # 264 - 257
            "naep_grade4_math_or_fall_2015_to_2024": 10.0,  # 240 - 230
            "naep_grade4_math_us_fall_2015_to_2024": 3.0,  # 241 - 238
            "naep_grade8_math_or_fall_2015_to_2024": 12.0,  # 280 - 268
            "naep_grade8_math_us_fall_2015_to_2024": 6.0,  # 281 - 275
        }, rows
        assert rows["attendance_fall_2018_19_to_2025_26"]["method"] == "first year - last year"
        assert rows["grade8_math_fall_2018_19_to_2025_26"]["kind"] == "est"  # spans the scoring change
        assert rows["naep_grade4_math_or_fall_2015_to_2024"]["unit"] == "points"
        assert rows["attendance_rise_2022_23_to_2025_26"]["method"] == "last year - first year"

    def test_wrong_direction_stops(self):
        """A series that moved the other way must stop the script, not store a wrongly labelled number."""
        changed = ROWS.replace("attendance_2025_26,65.2", "attendance_2025_26,85.0")
        self.write("analysis/data/student_results.csv", "id,value\n" + changed)
        os.makedirs(f"{self.root}/analysis/derived")
        result = subprocess.run(
            [sys.executable, f"{TOOLS}/derive_results.py"],
            env={"FOS_ROOT": self.root},
            capture_output=True,
            text=True,
            check=False,
        )
        assert result.returncode != 0
        assert "attendance 2018_19 to 2025_26 isn't a fall" in result.stderr, result.stderr


if __name__ == "__main__":
    unittest.main()
