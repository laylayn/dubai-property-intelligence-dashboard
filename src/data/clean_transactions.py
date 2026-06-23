"""Clean Dubai Land Department transaction data.

This script reads the raw DLD CSV from data/raw, standardizes and validates it,
creates dashboard/model columns, and writes cleaned outputs to data/processed.
The raw CSV is never modified.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_FILE = PROJECT_ROOT / "data" / "raw" / "transactions-2026-06-23.csv"
PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"
CLEANED_FILE = PROCESSED_DIR / "cleaned_transactions.csv"
MODEL_READY_FILE = PROCESSED_DIR / "model_ready_transactions.csv"
EXCLUDED_NON_RESIDENTIAL_FILE = (
    PROCESSED_DIR / "excluded_non_residential_transactions.csv"
)
REPORT_JSON_FILE = PROCESSED_DIR / "cleaning_report.json"
REPORT_TEXT_FILE = PROCESSED_DIR / "cleaning_summary.txt"
RESIDENTIAL_FILTER_REPORT_JSON_FILE = PROCESSED_DIR / "residential_filter_report.json"
RESIDENTIAL_FILTER_REPORT_TEXT_FILE = PROCESSED_DIR / "residential_filter_summary.txt"

SQM_TO_SQFT = 10.7639
LOW_PRICE_PER_SQFT_THRESHOLD = 100
HIGH_PRICE_PER_SQFT_THRESHOLD = 10_000
RESIDENTIAL_USAGE_TYPE = "residential"
RESIDENTIAL_PROPERTY_TYPE = "unit"
RESIDENTIAL_PROPERTY_SUB_TYPES = {
    "flat",
    "apartment",
    "hotel apartment",
    "villa",
    "residential villa",
    "attached villas",
    "townhouse",
    "town house",
}

EXPECTED_RAW_COLUMNS = {
    "transaction_number",
    "instance_date",
    "group_en",
    "procedure_en",
    "is_offplan_en",
    "is_free_hold_en",
    "usage_en",
    "area_en",
    "prop_type_en",
    "prop_sb_type_en",
    "trans_value",
    "procedure_area",
    "actual_area",
    "rooms_en",
    "parking",
    "nearest_metro_en",
    "nearest_mall_en",
    "nearest_landmark_en",
    "total_buyer",
    "total_seller",
    "master_project_en",
    "project_en",
}

TEXT_COLUMNS = [
    "transaction_number",
    "group_en",
    "procedure_en",
    "is_offplan_en",
    "is_free_hold_en",
    "usage_en",
    "area_en",
    "prop_type_en",
    "prop_sb_type_en",
    "rooms_en",
    "parking",
    "nearest_metro_en",
    "nearest_mall_en",
    "nearest_landmark_en",
    "master_project_en",
    "project_en",
]

NUMERIC_COLUMNS = [
    "trans_value",
    "procedure_area",
    "actual_area",
    "total_buyer",
    "total_seller",
]

BUSINESS_OUTPUT_COLUMNS = [
    "transaction_id",
    "date",
    "area",
    "property_type",
    "property_sub_type",
    "registration_type",
    "freehold_status",
    "usage_type",
    "rooms",
    "bedrooms_numeric",
    "parking",
    "nearest_metro",
    "nearest_mall",
    "nearest_landmark",
    "project",
    "master_project",
    "transaction_value_aed",
    "actual_area_sqm",
    "actual_area_sqft",
    "procedure_area_sqft",
    "price_per_sqft",
    "transaction_year",
    "transaction_month",
    "transaction_month_name",
    "data_quality_flag",
]


def load_raw_data(raw_file: Path = RAW_FILE) -> pd.DataFrame:
    """Load the raw DLD CSV without modifying it."""
    if not raw_file.exists():
        raise FileNotFoundError(
            f"Raw file not found: {raw_file}. Place the DLD CSV at this path."
        )
    return pd.read_csv(raw_file, encoding="utf-8-sig")


def to_snake_case(column_name: str) -> str:
    """Convert a column name to lowercase snake_case."""
    cleaned = column_name.lstrip("\ufeff").strip().lower()
    cleaned = re.sub(r"[^a-z0-9]+", "_", cleaned)
    return cleaned.strip("_")


def standardize_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Standardize all column names to lowercase snake_case."""
    standardized = df.copy()
    standardized.columns = [to_snake_case(column) for column in standardized.columns]
    return standardized


def validate_expected_columns(df: pd.DataFrame) -> None:
    """Fail early if the raw file structure is not the expected DLD export."""
    missing_columns = sorted(EXPECTED_RAW_COLUMNS - set(df.columns))
    if missing_columns:
        missing = ", ".join(missing_columns)
        raise ValueError(f"Raw CSV is missing required columns: {missing}")


def normalize_text_value(value: Any) -> Any:
    """Strip whitespace and normalize repeated spacing in a text value."""
    if pd.isna(value):
        return np.nan

    text = re.sub(r"\s+", " ", str(value)).strip()
    if text.lower() in {"", "nan", "none", "null", "na", "n/a", "-"}:
        return np.nan
    return text


def clean_text_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Clean whitespace and missing markers in text columns."""
    cleaned = df.copy()
    for column in TEXT_COLUMNS:
        if column in cleaned.columns:
            cleaned[column] = cleaned[column].map(normalize_text_value)
    return cleaned


def parse_dates(df: pd.DataFrame) -> pd.DataFrame:
    """Parse instance_date and create calendar fields."""
    parsed = df.copy()
    parsed["instance_date"] = pd.to_datetime(
        parsed["instance_date"], errors="coerce", dayfirst=False
    )
    parsed["transaction_date"] = parsed["instance_date"].dt.normalize()
    parsed["transaction_year"] = parsed["transaction_date"].dt.year.astype("Int64")
    parsed["transaction_month"] = parsed["transaction_date"].dt.month.astype("Int64")
    parsed["transaction_month_name"] = parsed["transaction_date"].dt.month_name()
    return parsed


def clean_numeric_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Convert numeric columns safely, coercing invalid values to missing."""
    cleaned = df.copy()
    for column in NUMERIC_COLUMNS:
        if column not in cleaned.columns:
            continue

        as_text = cleaned[column].astype("string")
        as_text = as_text.str.replace(",", "", regex=False)
        as_text = as_text.str.replace(r"[^\d.\-]", "", regex=True)
        as_text = as_text.replace({"": pd.NA, "-": pd.NA, ".": pd.NA})
        cleaned[column] = pd.to_numeric(as_text, errors="coerce")

    return cleaned


def parse_bedrooms_numeric(value: Any) -> float:
    """Convert residential room labels to numeric bedrooms.

    Examples:
        Studio -> 0
        1 B/R -> 1
        2 B/R -> 2
        Office or Shop -> missing
    """
    if pd.isna(value):
        return np.nan

    text = re.sub(r"\s+", " ", str(value)).strip().lower()
    if not text:
        return np.nan
    if "studio" in text:
        return 0.0

    match = re.match(r"^(\d+(?:\.\d+)?)\s*(?:b/?r|bed|bedroom|room)?", text)
    if match:
        return float(match.group(1))

    return np.nan


def remove_invalid_and_duplicate_rows(df: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, int]]:
    """Remove unusable rows and return removal counts for reporting."""
    working = df.copy()

    duplicate_rows_removed = int(working.duplicated().sum())
    working = working.drop_duplicates().copy()

    duplicate_transaction_ids_found = int(
        (
            working["transaction_number"].notna()
            & working["transaction_number"].duplicated(keep="first")
        ).sum()
    )
    working = working[
        ~(
            working["transaction_number"].notna()
            & working["transaction_number"].duplicated(keep="first")
        )
    ].copy()

    invalid_mask = (
        working["transaction_date"].isna()
        | working["trans_value"].isna()
        | (working["trans_value"] <= 0)
        | working["area_en"].isna()
        | working["actual_area"].isna()
        | (working["actual_area"] <= 0)
    )
    invalid_rows_removed = int(invalid_mask.sum())
    working = working.loc[~invalid_mask].copy()

    removal_counts = {
        "duplicate_rows_removed": duplicate_rows_removed,
        "duplicate_transaction_ids_found": duplicate_transaction_ids_found,
        "invalid_rows_removed": invalid_rows_removed,
    }
    return working, removal_counts


def create_derived_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create area, price, bedroom, and business-friendly output columns."""
    derived = df.copy()
    derived["actual_area_sqft"] = derived["actual_area"] * SQM_TO_SQFT
    derived["procedure_area_sqft"] = derived["procedure_area"] * SQM_TO_SQFT
    derived["price_per_sqft"] = derived["trans_value"] / derived["actual_area_sqft"]
    derived["bedrooms_numeric"] = derived["rooms_en"].map(parse_bedrooms_numeric)

    business = pd.DataFrame(
        {
            "transaction_id": derived["transaction_number"],
            "date": derived["transaction_date"],
            "area": derived["area_en"],
            "property_type": derived["prop_type_en"],
            "property_sub_type": derived["prop_sb_type_en"],
            "registration_type": derived["procedure_en"],
            "freehold_status": derived["is_free_hold_en"],
            "usage_type": derived["usage_en"],
            "rooms": derived["rooms_en"],
            "bedrooms_numeric": derived["bedrooms_numeric"],
            "parking": derived["parking"],
            "nearest_metro": derived["nearest_metro_en"],
            "nearest_mall": derived["nearest_mall_en"],
            "nearest_landmark": derived["nearest_landmark_en"],
            "project": derived["project_en"],
            "master_project": derived["master_project_en"],
            "transaction_value_aed": derived["trans_value"],
            "actual_area_sqm": derived["actual_area"],
            "actual_area_sqft": derived["actual_area_sqft"],
            "procedure_area_sqft": derived["procedure_area_sqft"],
            "price_per_sqft": derived["price_per_sqft"],
            "transaction_year": derived["transaction_year"],
            "transaction_month": derived["transaction_month"],
            "transaction_month_name": derived["transaction_month_name"],
        }
    )

    return flag_data_quality_issues(business)


def flag_data_quality_issues(df: pd.DataFrame) -> pd.DataFrame:
    """Flag suspicious derived values without deleting them."""
    flagged = df.copy()
    missing_derived = (
        flagged["transaction_value_aed"].isna()
        | flagged["actual_area_sqft"].isna()
        | flagged["price_per_sqft"].isna()
    )
    low_price = flagged["price_per_sqft"] < LOW_PRICE_PER_SQFT_THRESHOLD
    high_price = flagged["price_per_sqft"] > HIGH_PRICE_PER_SQFT_THRESHOLD

    flagged["data_quality_flag"] = np.select(
        [missing_derived, low_price, high_price],
        [
            "review_missing_derived_value",
            "review_low_price_per_sqft",
            "review_high_price_per_sqft",
        ],
        default="ok",
    )
    return flagged[BUSINESS_OUTPUT_COLUMNS]


def normalized_lower_text(series: pd.Series) -> pd.Series:
    """Normalize a text series for matching categories."""
    return series.astype("string").str.strip().str.lower().str.replace(
        r"\s+", " ", regex=True
    )


def filter_residential_model_ready_data(
    cleaned_df: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Filter cleaned data to residential-style rows for price prediction.

    The full cleaned dataset remains available for BI. The model-ready dataset
    is narrower because the first ML model is focused on residential property
    price prediction. Rows are included when they have valid target/feature
    values, pass the data quality checks, and look residential by usage,
    property type, and property subtype.
    """
    usage_type = normalized_lower_text(cleaned_df["usage_type"])
    property_type = normalized_lower_text(cleaned_df["property_type"])
    property_sub_type = normalized_lower_text(cleaned_df["property_sub_type"])

    residential_usage = (usage_type == RESIDENTIAL_USAGE_TYPE).fillna(False)
    unit_property_type = (property_type == RESIDENTIAL_PROPERTY_TYPE).fillna(False)
    residential_subtype = property_sub_type.isin(RESIDENTIAL_PROPERTY_SUB_TYPES)

    model_ready_mask = (
        cleaned_df["price_per_sqft"].notna()
        & (cleaned_df["price_per_sqft"] > 0)
        & cleaned_df["actual_area_sqft"].notna()
        & (cleaned_df["actual_area_sqft"] > 0)
        & cleaned_df["transaction_value_aed"].notna()
        & (cleaned_df["transaction_value_aed"] > 0)
        & cleaned_df["area"].notna()
        & cleaned_df["property_sub_type"].notna()
        & (cleaned_df["data_quality_flag"] == "ok")
        & (cleaned_df["usage_type"].isna() | residential_usage)
        & (cleaned_df["property_type"].isna() | unit_property_type)
        & residential_subtype
    )

    model_ready = cleaned_df.loc[model_ready_mask].copy()
    excluded = cleaned_df.loc[~model_ready_mask].copy()
    return model_ready, excluded


def make_model_ready_dataset(cleaned_df: pd.DataFrame) -> pd.DataFrame:
    """Backward-compatible wrapper for the residential model-ready filter."""
    model_ready, _ = filter_residential_model_ready_data(cleaned_df)
    return model_ready


def series_summary(series: pd.Series) -> dict[str, float | int | None]:
    """Return JSON-friendly summary statistics for one numeric column."""
    summary = series.describe(percentiles=[0.25, 0.5, 0.75])
    keys = ["count", "mean", "std", "min", "25%", "50%", "75%", "max"]
    return {
        key: None if pd.isna(summary.get(key)) else float(summary.get(key))
        for key in keys
    }


def build_cleaning_report(
    raw_df: pd.DataFrame,
    prepared_df: pd.DataFrame,
    cleaned_df: pd.DataFrame,
    removal_counts: dict[str, int],
) -> dict[str, Any]:
    """Create a machine-readable cleaning report."""
    raw_row_count = int(len(raw_df))
    cleaned_row_count = int(len(cleaned_df))

    date_min = cleaned_df["date"].min()
    date_max = cleaned_df["date"].max()
    report = {
        "raw_row_count": raw_row_count,
        "cleaned_row_count": cleaned_row_count,
        "rows_removed": int(raw_row_count - cleaned_row_count),
        "duplicate_rows_removed": removal_counts["duplicate_rows_removed"],
        "duplicate_transaction_ids_found": removal_counts[
            "duplicate_transaction_ids_found"
        ],
        "invalid_rows_removed": removal_counts["invalid_rows_removed"],
        "missing_values_before_cleaning": prepared_df.isna().sum().astype(int).to_dict(),
        "missing_values_after_cleaning": cleaned_df.isna().sum().astype(int).to_dict(),
        "date_range": {
            "start": None if pd.isna(date_min) else str(date_min.date()),
            "end": None if pd.isna(date_max) else str(date_max.date()),
        },
        "flagged_low_price_per_sqft_rows": int(
            (cleaned_df["data_quality_flag"] == "review_low_price_per_sqft").sum()
        ),
        "flagged_high_price_per_sqft_rows": int(
            (cleaned_df["data_quality_flag"] == "review_high_price_per_sqft").sum()
        ),
        "summary_statistics": {
            "transaction_value_aed": series_summary(
                cleaned_df["transaction_value_aed"]
            ),
            "actual_area_sqft": series_summary(cleaned_df["actual_area_sqft"]),
            "price_per_sqft": series_summary(cleaned_df["price_per_sqft"]),
        },
    }
    return report


def write_text_summary(report: dict[str, Any]) -> str:
    """Create a readable text version of the cleaning report."""
    stats = report["summary_statistics"]
    lines = [
        "Dubai Property Transactions Cleaning Summary",
        "=" * 52,
        f"Raw rows: {report['raw_row_count']}",
        f"Cleaned rows: {report['cleaned_row_count']}",
        f"Rows removed: {report['rows_removed']}",
        f"Exact duplicate rows removed: {report['duplicate_rows_removed']}",
        f"Duplicate transaction IDs found: {report['duplicate_transaction_ids_found']}",
        f"Invalid rows removed: {report['invalid_rows_removed']}",
        f"Date range: {report['date_range']['start']} to {report['date_range']['end']}",
        "",
        "Quality flags:",
        f"- Low price per sqft review rows: {report['flagged_low_price_per_sqft_rows']}",
        f"- High price per sqft review rows: {report['flagged_high_price_per_sqft_rows']}",
        "",
        "Summary statistics:",
    ]

    for column_name, column_stats in stats.items():
        lines.append(f"- {column_name}:")
        for stat_name, stat_value in column_stats.items():
            if stat_value is None:
                lines.append(f"  {stat_name}: missing")
            else:
                lines.append(f"  {stat_name}: {stat_value:,.2f}")

    return "\n".join(lines) + "\n"


def counts_for_report(series: pd.Series) -> dict[str, int]:
    """Return sorted value counts with missing labels for JSON/text reports."""
    counts = series.fillna("Missing").value_counts(dropna=False).sort_index()
    return {str(key): int(value) for key, value in counts.items()}


def build_residential_filter_report(
    cleaned_df: pd.DataFrame,
    model_ready_df: pd.DataFrame,
    excluded_df: pd.DataFrame,
) -> dict[str, Any]:
    """Build a report explaining the residential model-ready split."""
    return {
        "total_cleaned_rows": int(len(cleaned_df)),
        "residential_model_ready_rows": int(len(model_ready_df)),
        "excluded_rows": int(len(excluded_df)),
        "included_property_sub_types": counts_for_report(
            model_ready_df["property_sub_type"]
        ),
        "excluded_property_sub_types": counts_for_report(
            excluded_df["property_sub_type"]
        ),
        "included_usage_types": counts_for_report(model_ready_df["usage_type"]),
        "excluded_usage_types": counts_for_report(excluded_df["usage_type"]),
    }


def write_residential_filter_summary(report: dict[str, Any]) -> str:
    """Create a readable residential filter summary."""
    lines = [
        "Residential Model-Ready Filter Summary",
        "=" * 52,
        f"Total cleaned rows: {report['total_cleaned_rows']}",
        f"Residential model-ready rows: {report['residential_model_ready_rows']}",
        f"Excluded rows: {report['excluded_rows']}",
        "",
        "Included property sub-types:",
    ]

    for subtype, count in report["included_property_sub_types"].items():
        lines.append(f"- {subtype}: {count}")

    lines.append("")
    lines.append("Excluded property sub-types:")
    for subtype, count in report["excluded_property_sub_types"].items():
        lines.append(f"- {subtype}: {count}")

    lines.append("")
    lines.append("Included usage types:")
    for usage_type, count in report["included_usage_types"].items():
        lines.append(f"- {usage_type}: {count}")

    lines.append("")
    lines.append("Excluded usage types:")
    for usage_type, count in report["excluded_usage_types"].items():
        lines.append(f"- {usage_type}: {count}")

    return "\n".join(lines) + "\n"


def save_outputs(
    cleaned_df: pd.DataFrame,
    model_ready_df: pd.DataFrame,
    excluded_df: pd.DataFrame,
    report: dict[str, Any],
    residential_filter_report: dict[str, Any],
) -> None:
    """Save cleaned CSVs and cleaning reports to data/processed."""
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    cleaned_df.to_csv(CLEANED_FILE, index=False)
    model_ready_df.to_csv(MODEL_READY_FILE, index=False)
    excluded_df.to_csv(EXCLUDED_NON_RESIDENTIAL_FILE, index=False)

    REPORT_JSON_FILE.write_text(json.dumps(report, indent=2), encoding="utf-8")
    REPORT_TEXT_FILE.write_text(write_text_summary(report), encoding="utf-8")
    RESIDENTIAL_FILTER_REPORT_JSON_FILE.write_text(
        json.dumps(residential_filter_report, indent=2), encoding="utf-8"
    )
    RESIDENTIAL_FILTER_REPORT_TEXT_FILE.write_text(
        write_residential_filter_summary(residential_filter_report),
        encoding="utf-8",
    )


def run_validation_checks(
    cleaned_df: pd.DataFrame,
    raw_row_count: int,
) -> list[tuple[str, bool]]:
    """Run final validation checks and print PASS/FAIL results."""
    checks = [
        ("cleaned file exists", CLEANED_FILE.exists()),
        ("model-ready file exists", MODEL_READY_FILE.exists()),
        (
            "transaction_value_aed has no nulls and is greater than zero",
            cleaned_df["transaction_value_aed"].notna().all()
            and (cleaned_df["transaction_value_aed"] > 0).all(),
        ),
        (
            "actual_area_sqft has no nulls and is greater than zero",
            cleaned_df["actual_area_sqft"].notna().all()
            and (cleaned_df["actual_area_sqft"] > 0).all(),
        ),
        ("price_per_sqft exists", "price_per_sqft" in cleaned_df.columns),
        ("date parsing succeeded", cleaned_df["date"].notna().all()),
        ("area has no nulls", cleaned_df["area"].notna().all()),
        (
            "cleaned row count is less than or equal to raw row count",
            len(cleaned_df) <= raw_row_count,
        ),
    ]

    print("\nValidation checks")
    print("-" * 52)
    for check_name, passed in checks:
        status = "PASS" if passed else "FAIL"
        print(f"{status}: {check_name}")

    return checks


def clean_transactions(
    raw_df: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, dict[str, Any], dict[str, Any]]:
    """Run the full cleaning process on an in-memory raw dataframe."""
    standardized = standardize_columns(raw_df)
    validate_expected_columns(standardized)

    prepared = clean_text_columns(standardized)
    prepared = parse_dates(prepared)
    prepared = clean_numeric_columns(prepared)

    filtered, removal_counts = remove_invalid_and_duplicate_rows(prepared)
    cleaned = create_derived_features(filtered)
    model_ready, excluded = filter_residential_model_ready_data(cleaned)
    report = build_cleaning_report(raw_df, prepared, cleaned, removal_counts)
    residential_filter_report = build_residential_filter_report(
        cleaned, model_ready, excluded
    )

    return cleaned, model_ready, excluded, report, residential_filter_report


def main() -> int:
    """Command-line entrypoint."""
    print(f"Reading raw CSV: {RAW_FILE}")
    raw_df = load_raw_data()
    cleaned_df, model_ready_df, excluded_df, report, residential_filter_report = (
        clean_transactions(raw_df)
    )
    save_outputs(
        cleaned_df,
        model_ready_df,
        excluded_df,
        report,
        residential_filter_report,
    )

    print("\nCleaning complete")
    print("-" * 52)
    print(f"Raw rows: {report['raw_row_count']}")
    print(f"Cleaned rows: {report['cleaned_row_count']}")
    print(f"Rows removed: {report['rows_removed']}")
    print(f"Duplicate rows removed: {report['duplicate_rows_removed']}")
    print(f"Duplicate transaction IDs found: {report['duplicate_transaction_ids_found']}")
    print(f"Low price_per_sqft review rows: {report['flagged_low_price_per_sqft_rows']}")
    print(f"High price_per_sqft review rows: {report['flagged_high_price_per_sqft_rows']}")

    print("\nResidential model-ready filtering")
    print("-" * 52)
    print(f"Total cleaned rows: {residential_filter_report['total_cleaned_rows']}")
    print(
        "Residential model-ready rows: "
        f"{residential_filter_report['residential_model_ready_rows']}"
    )
    print(f"Excluded rows: {residential_filter_report['excluded_rows']}")
    print("Included property sub-types:")
    for subtype, count in residential_filter_report[
        "included_property_sub_types"
    ].items():
        print(f"- {subtype}: {count}")

    print(f"Saved cleaned dataset: {CLEANED_FILE}")
    print(f"Saved model-ready dataset: {MODEL_READY_FILE}")
    print(f"Saved excluded non-residential dataset: {EXCLUDED_NON_RESIDENTIAL_FILE}")
    print(f"Saved JSON report: {REPORT_JSON_FILE}")
    print(f"Saved text summary: {REPORT_TEXT_FILE}")
    print(f"Saved residential filter JSON report: {RESIDENTIAL_FILTER_REPORT_JSON_FILE}")
    print(f"Saved residential filter text summary: {RESIDENTIAL_FILTER_REPORT_TEXT_FILE}")

    checks = run_validation_checks(cleaned_df, report["raw_row_count"])

    print("\nFirst 10 cleaned rows")
    print("-" * 52)
    with pd.option_context("display.max_columns", None, "display.width", 240):
        print(cleaned_df.head(10).to_string(index=False))

    return 0 if all(passed for _, passed in checks) else 1


if __name__ == "__main__":
    sys.exit(main())
