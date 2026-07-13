# Statement date parsing.
# Shared by extraction (statement period header) and profiling (row dates).

import re
from datetime import date

# Year-less rows fall back to this only when the statement never states a
# year anywhere. Buckets stay distinct; only relative months matter then.
SYNTHETIC_BASE_YEAR = 2000

_MONTH_NAMES = {
    name: number
    for number, name in enumerate(
        ("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"),
        start=1,
    )
}

_YMD = re.compile(r"^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$")
_DMY = re.compile(r"^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$")
_DAY_MONTHNAME = re.compile(r"^(\d{1,2})[\s-]+([A-Z]{3,9})\.?(?:[\s-]+(\d{2,4}))?$")


def _full_year(raw: str) -> int:
    value = int(raw)
    return value + 2000 if value < 100 else value


def date_components(raw: str | None) -> tuple[int | None, int, int] | None:
    # Returns (year or None, month, day). Year is None for year-less formats
    # like "03 MAR"; the caller supplies one.
    text = re.sub(r"\s+", " ", (raw or "").strip().upper())
    if not text:
        return None
    if match := _YMD.match(text):
        return int(match.group(1)), int(match.group(2)), int(match.group(3))
    if match := _DMY.match(text):
        # Day first, the South African convention.
        return _full_year(match.group(3)), int(match.group(2)), int(match.group(1))
    if match := _DAY_MONTHNAME.match(text):
        month = _MONTH_NAMES.get(match.group(2)[:3])
        if month is None:
            return None
        year = _full_year(match.group(3)) if match.group(3) else None
        return year, month, int(match.group(1))
    return None


def parse_date(raw: str | None) -> date | None:
    # A single date that must carry its own year, as statement headers do.
    components = date_components(raw)
    if components is None or components[0] is None:
        return None
    year, month, day = components
    try:
        return date(year, month, day)
    except ValueError:
        return None


def parse_statement_dates(
    raw_dates: list[str | None], default_year: int | None = None
) -> list[date | None]:
    # Statements list rows chronologically, so year-less dates take the last
    # seen year and roll over when the month number drops (Dec to Jan).
    # default_year comes from the statement period header when the rows
    # themselves omit the year, which keeps the dates real rather than
    # synthetic.
    out: list[date | None] = []
    year: int | None = None
    last_month: int | None = None
    for raw in raw_dates:
        components = date_components(raw)
        if components is None:
            out.append(None)
            continue
        explicit_year, month, day = components
        if explicit_year is not None:
            year = explicit_year
        elif year is None:
            year = default_year if default_year is not None else SYNTHETIC_BASE_YEAR
        elif last_month is not None and month < last_month:
            year += 1
        try:
            parsed = date(year, month, day)
        except ValueError:
            out.append(None)
            continue
        last_month = month
        out.append(parsed)
    return out
