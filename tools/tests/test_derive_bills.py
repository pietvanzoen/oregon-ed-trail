"""Expected values are counted by hand from the fixture below; the stage patterns are the repo's own file."""

import json
import os
import shutil
import unittest

from helpers import TOOLS, ArchiveTest

TEXTS = [
    ("HB", 1, "First reading. Referred to Speaker's desk."),
    ("HB", 1, "Referred to Education with subsequent referral to Ways and Means."),
    ("HB", 1, "Public Hearing held."),
    ("HB", 1, "In committee upon adjournment."),
    ("SB", 1, "Introduction and first reading. Referred to President's desk."),
    ("SB", 1, "Public Hearing and Work Session held."),
    ("SB", 1, "Recommendation: Do pass with amendments and be referred to Ways and Means. (Printed A-Eng.)"),
    ("SB", 1, "Third reading.  Carried by Example.  Passed."),
    ("SB", 1, "Third reading. Carried by Example. Failed."),
    ("SB", 1, "Senate refused to concur in House amendments."),
    ("SB", 1, "Motion to withdraw from Rules failed."),
    ("SB", 1, "Governor signed."),
    ("SB", 1, "Something new."),
]


class DeriveBills(ArchiveTest):
    fetch = False

    def test_values(self):
        os.makedirs(f"{self.root}/tools")
        shutil.copy(os.path.join(TOOLS, "olis_action_stages.csv"), f"{self.root}/tools/")
        rows = [{"MeasurePrefix": p, "MeasureNumber": n, "ActionText": t} for p, n, t in TEXTS]
        self.write("sources/legislature/olis/2025R1/api_2025r1_history_bills_1.json", json.dumps({"value": rows}))
        got = {k: r["value"] for k, r in self.derive("bills").items()}
        assert (got["actions_2025"], got["action_texts_2025"], got["bills_2025"], got["bills_ended_2025"]) == (
            13,
            13,
            2,
            1,
        ), got
        assert (got["stage_introduced_2025"], got["stage_ended_2025"]) == (2, 1), got
        for stage in (
            "referred",
            "hearing",
            "work_session",
            "committee_report",
            "floor_passed",
            "floor_failed",
            "concurrence",
            "procedural",
            "governor",
            "unmatched",
        ):
            assert got[f"stage_{stage}_2025"] == 1, (stage, got)


if __name__ == "__main__":
    unittest.main()
