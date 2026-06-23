"""Load cleaned Dubai property transactions into PostgreSQL.

Usage:
    .venv/bin/python src/db/load_cleaned_to_postgres.py --replace

The script reads data/processed/cleaned_transactions.csv, creates the single
real_estate_transactions table, and appends the cleaned records.
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

import pandas as pd
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine


PROJECT_ROOT = Path(__file__).resolve().parents[2]
CLEANED_CSV = PROJECT_ROOT / "data" / "processed" / "cleaned_transactions.csv"
CREATE_TABLES_SQL = PROJECT_ROOT / "sql" / "create_tables.sql"

DATABASE_COLUMNS = [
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
    "price_per_sqft",
    "transaction_year",
    "transaction_month",
    "transaction_month_name",
    "data_quality_flag",
]


def get_database_url() -> str:
    """Read DATABASE_URL from .env.

    The database location is intentionally controlled by .env so the scripts
    work with Postgres.app, Docker, or another local PostgreSQL setup.
    """
    load_dotenv(PROJECT_ROOT / ".env")
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is not set. Create a .env file from .env.example and "
            "set DATABASE_URL for your local PostgreSQL database."
        )
    return database_url


def get_engine() -> Engine:
    """Create a SQLAlchemy engine for PostgreSQL."""
    return create_engine(get_database_url(), future=True)


def read_cleaned_csv(csv_path: Path = CLEANED_CSV) -> pd.DataFrame:
    """Read the cleaned CSV and keep only columns used by PostgreSQL."""
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Cleaned CSV not found: {csv_path}. Run Step 2 data cleaning first."
        )

    df = pd.read_csv(csv_path, parse_dates=["date"])
    missing_columns = [column for column in DATABASE_COLUMNS if column not in df.columns]
    if missing_columns:
        missing = ", ".join(missing_columns)
        raise ValueError(f"Cleaned CSV is missing required columns: {missing}")

    df = df[DATABASE_COLUMNS].copy()
    df["date"] = df["date"].dt.date
    return df


def execute_sql_file(engine: Engine, sql_path: Path) -> None:
    """Execute a SQL file containing PostgreSQL statements."""
    sql = sql_path.read_text(encoding="utf-8")
    with engine.begin() as connection:
        connection.exec_driver_sql(sql)


def create_table(engine: Engine, replace: bool) -> None:
    """Create the main table, optionally dropping it first for clean reloads."""
    with engine.begin() as connection:
        if replace:
            connection.execute(text("DROP TABLE IF EXISTS real_estate_transactions CASCADE;"))

    execute_sql_file(engine, CREATE_TABLES_SQL)


def load_dataframe(engine: Engine, df: pd.DataFrame) -> None:
    """Append cleaned transactions to the existing PostgreSQL table."""
    df.to_sql(
        "real_estate_transactions",
        engine,
        if_exists="append",
        index=False,
        chunksize=5_000,
        method="multi",
    )


def count_rows(engine: Engine) -> int:
    """Return final row count from PostgreSQL."""
    with engine.connect() as connection:
        return int(
            connection.execute(
                text("SELECT COUNT(*) FROM real_estate_transactions;")
            ).scalar_one()
        )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Load cleaned Dubai property transactions into PostgreSQL."
    )
    parser.add_argument(
        "--replace",
        action="store_true",
        help="Drop and recreate real_estate_transactions before loading.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    print("Connecting to PostgreSQL")
    print("-" * 60)

    try:
        database_url = get_database_url()
        engine = create_engine(database_url, future=True)
        print(f"Database URL: {database_url}")

        with engine.connect() as connection:
            connection.execute(text("SELECT 1;"))
        print("Connection status: PASS")

        print(f"Cleaned CSV path: {CLEANED_CSV}")
        df = read_cleaned_csv()
        print(f"Rows read from CSV: {len(df)}")
        print(f"Columns read from CSV: {len(df.columns)}")

        create_table(engine, replace=args.replace)
        load_dataframe(engine, df)
        final_count = count_rows(engine)

        print("\nLoad complete")
        print("-" * 60)
        print(f"Rows loaded: {len(df)}")
        print(f"Columns loaded: {len(df.columns)}")
        print(f"Final PostgreSQL row count: {final_count}")
        return 0
    except Exception as exc:
        print("Connection or load status: FAIL")
        print(f"Error: {exc}")
        print("\nTroubleshooting:")
        print("- Check that PostgreSQL is running.")
        print("- Check that the database dubai_property_db exists.")
        print("- Check that DATABASE_URL in .env is correct for your setup.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
