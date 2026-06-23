"""Create BI SQL views for the Dubai Property Intelligence Dashboard."""

from __future__ import annotations

import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text


PROJECT_ROOT = Path(__file__).resolve().parents[2]
SQL_DIR = PROJECT_ROOT / "sql"
VIEW_FILES = [
    SQL_DIR / "area_summary_view.sql",
    SQL_DIR / "monthly_trends_view.sql",
    SQL_DIR / "property_type_view.sql",
    SQL_DIR / "outlier_properties_view.sql",
]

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


def main() -> int:
    print("Creating SQL views")
    print("-" * 60)

    try:
        database_url = get_database_url()
        engine = create_engine(database_url, future=True)
        print(f"Database URL: {database_url}")

        with engine.connect() as connection:
            connection.execute(text("SELECT 1;"))
        print("Connection status: PASS")

        with engine.begin() as connection:
            for sql_file in VIEW_FILES:
                print(f"Executing: {sql_file}")
                connection.exec_driver_sql(sql_file.read_text(encoding="utf-8"))

        print("View creation status: PASS")
        print("Created views: area_summary_view, monthly_trends_view, property_type_view, outlier_properties_view")
        return 0
    except Exception as exc:
        print("View creation status: FAIL")
        print(f"Error: {exc}")
        print("\nTroubleshooting:")
        print("- Check that PostgreSQL is running.")
        print("- Check that the database dubai_property_db exists.")
        print("- Check that DATABASE_URL in .env is correct for your setup.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
