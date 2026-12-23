"""Expected values are worked out by hand from the fixture below, not copied from the script's output.

Four districts, 2026-27 columns only (the script reads no others):
- A (Portland SD 1J, 2180): ADMr 1,000, cap 110; 200 counted, 110 under the cap, 30 waiver -> 90 above, 60 left out
- B (Salem-Keizer SD 24J, 2142): ADMr 2,000, cap 220; 300 counted, 220 under the cap, 0 waiver -> 80 above, 80 left out
- C (Beaverton SD 48J, 2243): ADMr 1,000, cap 110; 100 counted, all under the cap, 10 waiver (an old waiver
  ODE still pays though the district is now under 11%) -> 0 above, 0 left out
- D: ADMr 1,000, cap 110; 120 counted, 110 under the cap, 20 waiver (more than the 10 above) -> 10 above, 0 left out
GPG per extended ADMw = (12M + 20M + 10M + 10M) / (1,000 + 2,000 + 1,000 + 1,000) = 52M / 5,000 = 10,400."""

import unittest

from helpers import ArchiveTest

HEAD = (
    "id,district,admr_2026_27,sped_2026_27,sped_above_cap_2026_27,sped_child_count_2026_27,"
    "extended_admw,general_purpose_grant,source\n"
)
ROWS = """2180,A,1000,110,30,200,1000,12000000,x
2142,B,2000,220,0,300,2000,20000000,x
2243,C,1000,100,10,100,1000,10000000,x
9999,D,1000,110,20,120,1000,10000000,x
"""


class DeriveSpecialEducationCap(ArchiveTest):
    fetch = False

    def setUp(self):
        super().setUp()
        self.write("analysis/data/ssf_districts_2026-27.csv", HEAD + ROWS)
        self.rows = self.derive("special_education_cap")
        self.got = {k: r["value"] for k, r in self.rows.items()}

    def test_values(self):
        expected = {
            "districts": 4,
            "child_count": 720,
            "cap_base_admr": 5000,
            "child_count_share": 14.4,  # 720 / 5,000
            "weight_under_cap": 540,
            "weight_waiver": 60,
            "weighted_share": 12.0,  # (540 + 60) / 5,000
            "districts_over_cap": 3,  # A, B, D
            "districts_over_cap_no_waiver": 1,  # B
            "districts_with_waiver": 3,  # A, C, D
            "students_above_cap": 180,  # 90 + 80 + 10
            "students_unweighted": 140,  # 60 + 80 + 0 (D's waiver covers its 10 and more)
            "students_waiver_covered": 40,  # A 30 + B 0 + D min(10, 20) = 10
            "students_weighted_under": 540,  # A 110 + B 220 + C 100 + D 110
            "count_share_weighted_under": 75.0,  # 540 / 720
            "count_share_waiver": 5.6,  # 40 / 720
            "count_share_unweighted": 19.4,  # 140 / 720
            "waiver_coverage_statewide": 22.2,  # covered: A 30, B 0, D min(10, 20) = 10 -> 40 / 180
            "waiver_coverage_median": 33.3,  # A 30/90 = 33.3, B 0, D 10/10 = 100 -> median 33.3
            "gpg_per_ext_admw": 10400,
            "waiver_value_year": 0.6,  # 60 x 10,400 = 624,000
            "unweighted_value_year": 1.5,  # 140 x 10,400 = 1,456,000
            "unweighted_value_share": 2.8,  # 1,456,000 / 52M
            # 12% cap: A min(200, 120) = 120, B 240, C 100, D 120; under 11% today: 110, 220, 100, 110
            "cap12_added_on_top": 40,  # 10 + 20 + 0 + 10
            # toward the cap: A max(0, 120 - 140) = 0, B 240 - 220 = 20, C 0, D max(0, 120 - 130) = 0
            "cap12_added_toward": 20,
            "cap12_on_top_value_biennium": 0.8,  # 40 x 10,400 x 2 = 832,000
            "cap12_toward_value_biennium": 0.4,  # 20 x 10,400 x 2 = 416,000
            "portland_unweighted": 60,
            "portland_unweighted_value_year": 0.7,  # 60 x A's 12,000 = 720,000
            "salem_keizer_unweighted": 80,
            "salem_keizer_unweighted_value_year": 0.8,  # 80 x B's 10,000 = 800,000
            "beaverton_unweighted": 0,
            "beaverton_unweighted_value_year": 0.0,
        }
        assert set(self.got) == set(expected), set(self.got) ^ set(expected)
        for k, v in expected.items():
            with self.subTest(k):
                self.assertAlmostEqual(self.got[k], v, places=6)

    def test_invariants(self):
        g = self.got
        assert g["students_unweighted"] <= g["students_above_cap"]
        assert g["cap12_added_toward"] <= g["cap12_added_on_top"]
        assert all(self.rows[k]["kind"] == "est" for k in self.rows if "value" in k), "dollar figures are estimates"


if __name__ == "__main__":
    unittest.main()
