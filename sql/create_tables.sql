-- Step 3: Main table for the cleaned Dubai property transactions dataset.
-- This project intentionally uses one main table plus SQL views for BI.

CREATE TABLE IF NOT EXISTS real_estate_transactions (
    transaction_id TEXT PRIMARY KEY,
    date DATE NOT NULL,
    area TEXT NOT NULL,
    property_type TEXT,
    property_sub_type TEXT,
    registration_type TEXT,
    freehold_status TEXT,
    usage_type TEXT,
    rooms TEXT,
    bedrooms_numeric NUMERIC,
    parking TEXT,
    nearest_metro TEXT,
    nearest_mall TEXT,
    nearest_landmark TEXT,
    project TEXT,
    master_project TEXT,
    transaction_value_aed NUMERIC NOT NULL,
    actual_area_sqm NUMERIC NOT NULL,
    actual_area_sqft NUMERIC NOT NULL,
    price_per_sqft NUMERIC,
    transaction_year INTEGER,
    transaction_month INTEGER,
    transaction_month_name TEXT,
    data_quality_flag TEXT
);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_date
    ON real_estate_transactions (date);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_area
    ON real_estate_transactions (area);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_property_type
    ON real_estate_transactions (property_type);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_property_sub_type
    ON real_estate_transactions (property_sub_type);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_year
    ON real_estate_transactions (transaction_year);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_month
    ON real_estate_transactions (transaction_month);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_price_per_sqft
    ON real_estate_transactions (price_per_sqft);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_data_quality_flag
    ON real_estate_transactions (data_quality_flag);

