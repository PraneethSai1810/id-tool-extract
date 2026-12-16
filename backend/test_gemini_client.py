import json
import os
import unittest
from unittest.mock import patch

os.environ["GEMINI_API_KEY"] = "unit-test-key"

from gemini_client import extract_id_details


class ExtractIDNameTests(unittest.TestCase):
    @patch("gemini_client._call_gemini")
    def test_splits_domestic_name_at_last_space(self, call_gemini):
        call_gemini.return_value = json.dumps(
            {
                "document_type": "Aadhaar",
                "full_name": "A B Kumar",
                "given_name": None,
                "surname": None,
                "gender": None,
            }
        )

        extracted = extract_id_details(b"document", "image/jpeg")

        self.assertEqual(extracted["first_name"], "A B")
        self.assertEqual(extracted["last_name"], "Kumar")
        self.assertNotIn("full_name", extracted)

    @patch("gemini_client._call_gemini")
    def test_maps_passport_given_name_and_surname(self, call_gemini):
        call_gemini.return_value = json.dumps(
            {
                "document_type": "Passport",
                "full_name": None,
                "given_name": "A B",
                "surname": "Kumar",
                "gender": None,
            }
        )

        extracted = extract_id_details(b"document", "image/jpeg")

        self.assertEqual(extracted["first_name"], "A B")
        self.assertEqual(extracted["last_name"], "Kumar")
        self.assertNotIn("given_name", extracted)
        self.assertNotIn("surname", extracted)


if __name__ == "__main__":
    unittest.main()
