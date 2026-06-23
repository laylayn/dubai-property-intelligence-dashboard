-- Create the main table for Dubai real estate transactions.
-- Adjust column names and types to match the cleaned DLD CSV schema.

CREATE TABLE IF NOT EXISTS real_estate_transactions (
    transaction_id TEXT PRIMARY KEY,
    transaction_date DATE NOT NULL,
    area_name TEXT,
    property_type TEXT,
    property_subtype TEXT,
    transaction_type TEXT,
    bedrooms NUMERIC,
    size_sqft NUMERIC,
    price_aed NUMERIC,
    price_per_sqft NUMERIC,
    latitude NUMERIC,
    longitude NUMERIC,
    source_file TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_date
    ON real_estate_transactions (transaction_date);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_area
    ON real_estate_transactions (area_name);

CREATE INDEX IF NOT EXISTS idx_real_estate_transactions_price_psf
    ON real_estate_transactions (price_per_sqft);

