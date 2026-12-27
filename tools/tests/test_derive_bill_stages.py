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
    ("SB", 1, "Chapter 422, 2025 Laws."),
    ("SB", 1, "Speaker signed."),
    ("SB", 1, "Representatives Lively, Harbick, Hudson appointed House conferees."),
    ("SB", 1, "Assigned to Subcommittee On Education."),
    ("SB", 1, "Second reading."),
    ("SB", 1, "Third reading."),
]


class DeriveBillStages(ArchiveTest):
    fetch = False

    def history(self, texts):
        os.makedirs(f"{self.root}/tools")
        shutil.copy(os.path.join(TOOLS, "olis_action_stages.csv"), f"{self.root}/tools/")
        rows = [{"MeasurePrefix": p, "MeasureNumber": n, "ActionText": t} for p, n, t in texts]
        self.write("sources/legislature/olis/2025R1/api_2025r1_history_bills_1.json", json.dumps({"value": rows}))

    def test_values(self):
        self.history(TEXTS)
        got = {k: r["value"] for k, r in self.derive("bill_stages").items()}
        assert (got["actions_2025"], got["action_texts_2025"], got["bills_2025"], got["bills_ended_2025"]) == (
            18,
            18,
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
            "law",
            "signed_by_officers",
            "conference",
            "subcommittee",
            "second_reading",
            "third_reading",
        ):
            assert got[f"stage_{stage}_2025"] == 1, (stage, got)
        assert sum(v for k, v in got.items() if k.startswith("stage_")) == got["actions_2025"], got

    def test_consent_calendar_wording_of_2023(self):
        self.history(
            [
                ("SB", 1, "Rules suspended, taken from 05-24 Calendar and placed on Consent Calendar for 05-25."),
                ("SB", 1, "By order of the Speaker, SB 1 is hereby removed from the Consent Calendar."),
                ("SB", 1, "Read third time under Consent Calendar. Passed."),
            ]
        )
        got = {k: r["value"] for k, r in self.derive("bill_stages").items()}
        assert (got["stage_procedural_2025"], got["stage_floor_passed_2025"]) == (2, 1), got

    def test_unmatched_fails(self):
        self.history([("SB", 1, "Something new.")])
        r = self.run_tool("derive_bill_stages.py")
        assert r.returncode != 0 and "Something new." in r.stderr, r.stderr


if __name__ == "__main__":
    unittest.main()
