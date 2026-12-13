import unittest
from scripts.refresh import aggregate


def row(day, detections, tested, source='SENTINEL', flag='1'):
    return dict(COUNTRY_CODE='JPN', ISO_WEEKSTARTDATE=day, INF_ALL=detections,
                SPEC_PROCESSED_NB=tested, ORIGIN_SOURCE=source,
                PSOURCE_SUBTYPE_INF=flag, PSOURCE_PPOS_INF=flag)


class ExtractTests(unittest.TestCase):
    def test_weighted_positivity_and_week_start(self):
        result = aggregate([row('2024-01-29','1','10'), row('2024-01-22','5','100'),
                            row('2024-02-05','0','50')])['JPN']
        self.assertEqual(result['2024-01']['positive'], 6)
        self.assertEqual(result['2024-01']['tested'], 110)
        self.assertEqual(result['2024-02']['detections'], 0)

    def test_preferred_sources_and_valid_pairs(self):
        result = aggregate([row('2024-01-01','5','10'),
                            row('2024-01-01','2','10','NONSENTINEL'),
                            row('2024-01-01','8','10','NOTDEFINED',''),
                            row('2024-01-08','4','1'),
                            row('2024-01-15','3','','NOTDEFINED',''),
                            row('2024-02-05','','30')])['JPN']
        self.assertEqual(result, {'2024-01': dict(detections=14, weeks=3,
                                                 positive=7, tested=20, testWeeks=1)})

    def test_duplicate_source_fails(self):
        with self.assertRaises(ValueError):
            aggregate([row('2024-01-01','5','10')] * 2)
