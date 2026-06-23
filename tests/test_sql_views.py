from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SQL_DIR = PROJECT_ROOT / "sql"
CHECK_DATABASE_SCRIPT = PROJECT_ROOT / "src" / "db" / "check_database.py"


def read_sql(filename: str) -> str:
    return (SQL_DIR / filename).read_text(encoding="utf-8").lower()


def test_sql_files_exist():
    required_files = [
        "create_tables.sql",
        "area_summary_view.sql",
        "monthly_trends_view.sql",
        "property_type_view.sql",
        "outlier_properties_view.sql",
        "create_all_views.sql",
    ]

    for filename in required_files:
        assert (SQL_DIR / filename).exists()


def test_required_view_names_are_present():
    expected_views = [
        ("area_summary_view.sql", "area_summary_view"),
        ("monthly_trends_view.sql", "monthly_trends_view"),
        ("property_type_view.sql", "property_type_view"),
        ("outlier_properties_view.sql", "outlier_properties_view"),
    ]

    for filename, view_name in expected_views:
        sql = read_sql(filename)
        assert f"create or replace view {view_name}" in sql


def test_create_table_contains_expected_columns_and_indexes():
    sql = read_sql("create_tables.sql")

    expected_columns = [
        "transaction_id",
        "date",
        "area",
        "property_type",
        "property_sub_type",
        "transaction_value_aed",
        "actual_area_sqft",
        "price_per_sqft",
        "transaction_year",
        "transaction_month",
        "data_quality_flag",
    ]

    for column in expected_columns:
        assert column in sql

    expected_indexes = [
        "idx_real_estate_transactions_date",
        "idx_real_estate_transactions_area",
        "idx_real_estate_transactions_property_type",
        "idx_real_estate_transactions_property_sub_type",
        "idx_real_estate_transactions_year",
        "idx_real_estate_transactions_month",
        "idx_real_estate_transactions_price_per_sqft",
        "idx_real_estate_transactions_data_quality_flag",
    ]

    for index_name in expected_indexes:
        assert index_name in sql


def test_summary_views_contain_expected_median_calculations():
    area_sql = read_sql("area_summary_view.sql")
    monthly_sql = read_sql("monthly_trends_view.sql")
    property_sql = read_sql("property_type_view.sql")

    for sql in [area_sql, monthly_sql, property_sql]:
        assert "percentile_cont(0.5)" in sql
        assert "median_transaction_value_aed" in sql
        assert "median_price_per_sqft" in sql
        assert "total_transaction_value_aed" in sql
        assert "avg_size_sqft" in sql


def test_outlier_view_contains_iqr_logic_and_reasons():
    sql = read_sql("outlier_properties_view.sql")

    assert "percentile_cont(0.25)" in sql
    assert "percentile_cont(0.75)" in sql
    assert "iqr_price_per_sqft" in sql
    assert "deviation_from_median_pct" in sql
    assert "low_outlier" in sql
    assert "high_outlier" in sql
    assert "much higher than similar properties" in sql
    assert "much lower than similar properties" in sql


def test_check_database_prioritizes_flagged_outlier_sample():
    script = CHECK_DATABASE_SCRIPT.read_text(encoding="utf-8").lower()

    assert "where outlier_status != 'normal'" in script
    assert "order by abs(deviation_from_median_pct) desc" in script
    assert "outlier_properties_flagged_sample.csv" in script
    assert "outlier_status_counts.csv" in script
