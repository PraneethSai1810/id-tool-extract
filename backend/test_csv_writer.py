import csv
import os
import unittest
from datetime import date
from uuid import uuid4

from csv_writer import calculate_age_on_travel, create_csv_file


class CalculateAgeOnTravelTests(unittest.TestCase):
    def test_calculates_exact_age_from_day_first_birth_date(self):
        self.assertEqual(
            calculate_age_on_travel("15/06/2020", date(2022, 8, 20)),
            "2 years, 2 months, 5 days",
        )

    def test_handles_month_end_birth_dates(self):
        self.assertEqual(
            calculate_age_on_travel("2020-01-31", date(2020, 2, 29)),
            "0 years, 1 month, 0 days",
        )

    def test_returns_no_age_for_unusable_dates(self):
        self.assertIsNone(
            calculate_age_on_travel("not a date", date(2025, 1, 1))
        )
        self.assertIsNone(
            calculate_age_on_travel("2025-01-02", date(2025, 1, 1))
        )
        self.assertIsNone(calculate_age_on_travel("2000-01-01", None))

    def test_csv_includes_group_travel_date_and_calculated_age(self):
        csv_path = create_csv_file(
            str(uuid4()),
            [{"trip_id": "group-1", "dob": "15/06/2020"}],
            date(2022, 8, 20),
        )

        try:
            with open(csv_path, newline="", encoding="utf-8") as csv_file:
                row = next(csv.DictReader(csv_file))
        finally:
            os.remove(csv_path)

        self.assertEqual(row["travel_date"], "2022-08-20")
        self.assertEqual(row["age_on_travel_date"], "2 years, 2 months, 5 days")
        self.assertIn("first_name", row)
        self.assertNotIn("full_name", row)

    def test_csv_splits_legacy_full_name_at_last_space(self):
        csv_path = create_csv_file(
            str(uuid4()),
            [{"trip_id": "group-1", "full_name": "A B Kumar"}],
        )

        try:
            with open(csv_path, newline="", encoding="utf-8") as csv_file:
                row = next(csv.DictReader(csv_file))
        finally:
            os.remove(csv_path)

        self.assertEqual(row["first_name"], "A B")
        self.assertEqual(row["last_name"], "Kumar")


if __name__ == "__main__":
    unittest.main()
