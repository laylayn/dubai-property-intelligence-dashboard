"""Validate PostgreSQL tables and BI views.

The script prints PASS/FAIL checks, displays sample rows from each view, and
saves those samples as CSV files in data/processed/sql_view_samples.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pandas as pd
from dotenv import load_dotenv
from sqlalchemy import create_engine, text


PROJECT_ROOT = Path(__file__).resolve().parents[2]
SAMPLE_DIR = PROJECT_ROOT / "data" / "processed" / "sql_view_samples"
VIEWS = [
    "area_summary_view",
    "monthly_trends_view",
    "property_type_view",
    "outlier_properties_view",
]

SAMPLE_FILES = {
    "area_summary_view": "area_summary_sample.csv",
    "monthly_trends_view": "monthly_trends_sample.csv",
    "property_type_view": "property_type_sample.csv",
    "outlier_properties_view": "outlier_properties_sample.csv",
}
OUTLIER_FLAGGED_SAMPLE_FILE = "outlier_properties_flagged_sample.csv"
OUTLIER_STATUS_COUNTS_FILE = "outlier_status_counts.csv"


def get_database_url() -> str:
    """Read DATABASE_URL from .env without assuming Docker."""
    load_dotenv(PROJECT_ROOT / ".env")
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is not set. Create a .env file from .env.example and "
            "set DATABASE_URL for your local PostgreSQL database."
        )
    return database_url


def print_check(check_name: str, passed: bool) -> tuple[str, bool]:
    status = "PASS" if passed else "FAIL"
    print(f"{status}: {check_name}")
    return check_name, passed


def scalar(connection, sql: str):
    return connection.execute(text(sql)).scalar_one()


def main() -> int:
    SAMPLE_DIR.mkdir(parents=True, exist_ok=True)

    print("Database validation checks")
    print("-" * 60)

    checks: list[tuple[str, bool]] = []
    try:
        database_url = get_database_url()
        engine = create_engine(database_url, future=True)
        print(f"Database URL: {database_url}")

        with engine.connect() as connection:
            table_exists = bool(
                scalar(
                    connection,
                    """
                    SELECT EXISTS (
                        SELECT 1
                        FROM information_schema.tables
                        WHERE table_schema = 'public'
                          AND table_name = 'real_estate_transactions'
                    );
                    """,
                )
            )
            checks.append(print_check("table exists", table_exists))

            row_count = int(
                scalar(connection, "SELECT COUNT(*) FROM real_estate_transactions;")
            )
            checks.append(print_check("row count is greater than zero", row_count > 0))
            print(f"PostgreSQL row count: {row_count}")

            existing_views = set(
                pd.read_sql(
                    text(
                        """
                        SELECT table_name
                        FROM information_schema.views
                        WHERE table_schema = 'public';
                        """
                    ),
                    connection,
                )["table_name"]
            )
            all_views_exist = all(view_name in existing_views for view_name in VIEWS)
            checks.append(print_check("all four views exist", all_views_exist))

            for view_name in VIEWS:
                view_count = int(
                    scalar(connection, f"SELECT COUNT(*) FROM {view_name};")
                )
                checks.append(
                    print_check(f"{view_name} returns rows", view_count > 0)
                )

            null_model_ready_price_count = int(
                scalar(
                    connection,
                    """
                    SELECT COUNT(*)
                    FROM real_estate_transactions
                    WHERE data_quality_flag = 'ok'
                      AND price_per_sqft IS NULL;
                    """,
                )
            )
            checks.append(
                print_check(
                    "price_per_sqft has no nulls in model-ready rows",
                    null_model_ready_price_count == 0,
                )
            )

            non_positive_value_count = int(
                scalar(
                    connection,
                    """
                    SELECT COUNT(*)
                    FROM real_estate_transactions
                    WHERE transaction_value_aed <= 0;
                    """,
                )
            )
            checks.append(
                print_check(
                    "there are no zero or negative transaction_value_aed values",
                    non_positive_value_count == 0,
                )
            )

            print("\nSQL view samples")
            print("-" * 60)
            for view_name, file_name in SAMPLE_FILES.items():
                sample = pd.read_sql(
                    text(f"SELECT * FROM {view_name} LIMIT 5;"), connection
                )
                output_path = SAMPLE_DIR / file_name
                sample.to_csv(output_path, index=False)

                if view_name == "outlier_properties_view":
                    print(f"\nSaved general outlier sample: {output_path}")
                    continue

                print(f"\n{view_name} first rows")
                print(sample.to_string(index=False))
                print(f"Saved sample: {output_path}")

            outlier_status_counts = pd.read_sql(
                text(
                    """
                    SELECT
                        outlier_status,
                        COUNT(*) AS row_count
                    FROM outlier_properties_view
                    GROUP BY outlier_status
                    ORDER BY outlier_status;
                    """
                ),
                connection,
            )
            status_counts_path = SAMPLE_DIR / OUTLIER_STATUS_COUNTS_FILE
            outlier_status_counts.to_csv(status_counts_path, index=False)

            counts_by_status = dict(
                zip(
                    outlier_status_counts["outlier_status"],
                    outlier_status_counts["row_count"],
                )
            )
            high_count = int(counts_by_status.get("high_outlier", 0))
            low_count = int(counts_by_status.get("low_outlier", 0))
            normal_count = int(counts_by_status.get("normal", 0))

            print("\nOutlier status counts")
            print("-" * 60)
            print(f"high_outlier: {high_count}")
            print(f"low_outlier: {low_count}")
            print(f"normal: {normal_count}")
            print(f"Saved outlier status counts: {status_counts_path}")

            flagged_outliers = pd.read_sql(
                text(
                    """
                    SELECT *
                    FROM outlier_properties_view
                    WHERE outlier_status != 'normal'
                    ORDER BY ABS(deviation_from_median_pct) DESC
                    LIMIT 10;
                    """
                ),
                connection,
            )

            if flagged_outliers.empty:
                print(
                    "\nNo flagged outliers found. Exporting normal rows as a fallback "
                    "sample so the file is still created."
                )
                flagged_outliers = pd.read_sql(
                    text(
                        """
                        SELECT *
                        FROM outlier_properties_view
                        WHERE outlier_status = 'normal'
                        LIMIT 10;
                        """
                    ),
                    connection,
                )

            flagged_sample_path = SAMPLE_DIR / OUTLIER_FLAGGED_SAMPLE_FILE
            flagged_outliers.to_csv(flagged_sample_path, index=False)

            print("\nFlagged outlier sample first rows")
            print("-" * 60)
            print(flagged_outliers.to_string(index=False))
            print(f"Saved flagged outlier sample: {flagged_sample_path}")

        return 0 if all(passed for _, passed in checks) else 1
    except Exception as exc:
        print("FAIL: database validation could not complete")
        print(f"Error: {exc}")
        print("\nTroubleshooting:")
        print("- Check that PostgreSQL is running.")
        print("- Check that the database dubai_property_db exists.")
        print("- Check that DATABASE_URL in .env is correct for your setup.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
