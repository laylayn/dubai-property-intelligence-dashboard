import sys
from pathlib import Path

import numpy as np
import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from src.data.clean_transactions import (  # noqa: E402
    BUSINESS_OUTPUT_COLUMNS,
    SQM_TO_SQFT,
    create_derived_features,
    parse_bedrooms_numeric,
    standardize_columns,
)


def test_price_per_sqft_calculation():
    df = pd.DataFrame(
        {
            "transaction_number": ["TX-1"],
            "transaction_date": [pd.Timestamp("2026-06-23")],
            "area_en": ["Dubai Marina"],
            "prop_type_en": ["Unit"],
            "prop_sb_type_en": ["Flat"],
            "procedure_en": ["Sell"],
            "is_free_hold_en": ["Free Hold"],
            "usage_en": ["Residential"],
            "rooms_en": ["1 B/R"],
            "parking": ["1"],
            "nearest_metro_en": ["Metro"],
            "nearest_mall_en": ["Mall"],
            "nearest_landmark_en": ["Landmark"],
            "project_en": ["Project"],
            "master_project_en": ["Master"],
            "trans_value": [1_076_390.0],
            "actual_area": [100.0],
            "procedure_area": [100.0],
            "transaction_year": [2026],
            "transaction_month": [6],
            "transaction_month_name": ["June"],
        }
    )

    cleaned = create_derived_features(df)

    assert np.isclose(cleaned.loc[0, "actual_area_sqft"], 100 * SQM_TO_SQFT)
    assert np.isclose(cleaned.loc[0, "price_per_sqft"], 1000.0)


def test_bedroom_parsing():
    assert parse_bedrooms_numeric("Studio") == 0
    assert parse_bedrooms_numeric("1 B/R") == 1
    assert parse_bedrooms_numeric("2 B/R") == 2
    assert np.isnan(parse_bedrooms_numeric("Office"))
    assert np.isnan(parse_bedrooms_numeric("Shop"))


def test_column_standardization():
    df = pd.DataFrame(columns=["TRANSACTION_NUMBER", " INSTANCE_DATE ", "PROP-SB TYPE EN"])

    standardized = standardize_columns(df)

    assert list(standardized.columns) == [
        "transaction_number",
        "instance_date",
        "prop_sb_type_en",
    ]


def test_required_output_columns():
    assert set(BUSINESS_OUTPUT_COLUMNS) == {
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
    }

