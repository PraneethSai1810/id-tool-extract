import csv
import calendar
import os
import re
import tempfile
from datetime import date, datetime

from name_utils import split_name_at_last_space


FIELDNAMES = [
    "trip_id",
    "title",
    "document_type",
    "id_number",
    "first_name",
    "last_name",
    "dob",
    "travel_date",
    "age_on_travel_date",
    "gender",
    "issue_date",
    "expiry_date",
    "scanned_at",
]


DOB_FORMATS = (
    "%Y-%m-%d",
    "%d/%m/%Y",
    "%d-%m-%Y",
    "%d.%m.%Y",
    "%d %b %Y",
    "%d %B %Y",
)


def _parse_date(value: str | None) -> date | None:
    if not value:
        return None

    value = value.strip()
    for date_format in DOB_FORMATS:
        try:
            return datetime.strptime(value, date_format).date()
        except ValueError:
            continue

    year_match = re.search(r"(?<!\d)((?:19|20)\d{2})(?!\d)", value)
    if year_match:
        return date(int(year_match.group(1)), 1, 1)

    return None


def _add_months(value: date, months: int) -> date:
    month_index = value.month - 1 + months
    year = value.year + month_index // 12
    month = month_index % 12 + 1
    day = min(value.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


def calculate_age_on_travel(
    dob_value: str | None,
    travel_date: date | None,
) -> str | None:
    dob = _parse_date(dob_value)
    if dob is None or travel_date is None or dob > travel_date:
        return None

    years = travel_date.year - dob.year
    if _add_months(dob, years * 12) > travel_date:
        years -= 1

    months = 0
    while (
        months < 11
        and _add_months(dob, (years * 12) + months + 1) <= travel_date
    ):
        months += 1

    age_start = _add_months(dob, (years * 12) + months)
    days = (travel_date - age_start).days

    age_parts = (
        (years, "year"),
        (months, "month"),
        (days, "day"),
    )
    return ", ".join(
        f"{value} {unit}{'' if value == 1 else 's'}"
        for value, unit in age_parts
    )


def _names_for_row(row) -> tuple[str | None, str | None]:
    first_name = row.get("first_name")
    last_name = row.get("last_name")
    if first_name is not None or last_name is not None:
        return first_name, last_name

    if row.get("given_name") or row.get("surname"):
        return row.get("given_name"), row.get("surname")

    return split_name_at_last_space(row.get("full_name"))


def create_csv_file(
    trip_id: str,
    rows,
    travel_date: date | None = None,
) -> str:

    temp_dir = tempfile.gettempdir()

    path = os.path.join(
        temp_dir,
        f"id_scan_{trip_id}.csv"
    )

    with open(
        path,
        mode="w",
        newline="",
        encoding="utf-8",
    ) as f:

        writer = csv.DictWriter(
            f,
            fieldnames=FIELDNAMES,
        )

        writer.writeheader()

        for row in rows:
            output_row = {
                field: row.get(field)
                for field in FIELDNAMES
            }
            output_row["first_name"], output_row["last_name"] = _names_for_row(row)
            output_row["travel_date"] = (
                travel_date.isoformat() if travel_date else ""
            )
            output_row["age_on_travel_date"] = (
                calculate_age_on_travel(row.get("dob"), travel_date) or ""
            )
            writer.writerow(output_row)

    return path