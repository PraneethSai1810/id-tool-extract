import unittest

from name_utils import split_name_at_last_space


class SplitNameAtLastSpaceTests(unittest.TestCase):
    def test_keeps_all_but_final_word_in_first_name(self):
        self.assertEqual(
            split_name_at_last_space("  A   B Kumar  "),
            ("A B", "Kumar"),
        )

    def test_single_word_name_has_no_last_name(self):
        self.assertEqual(split_name_at_last_space("Aadhaar"), ("Aadhaar", None))

    def test_empty_name_has_no_name_parts(self):
        self.assertEqual(split_name_at_last_space("  "), (None, None))


if __name__ == "__main__":
    unittest.main()
