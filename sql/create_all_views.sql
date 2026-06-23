-- Step 4: Create all BI views.
-- Run this file with psql from the project root:
-- psql "$DATABASE_URL" -f sql/create_all_views.sql

CREATE OR REPLACE VIEW area_summary_view AS
SELECT
    area,
    COUNT(*) AS transaction_count,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY transaction_value_aed)
        AS median_transaction_value_aed,
    AVG(transaction_value_aed) AS avg_transaction_value_aed,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_per_sqft)
        AS median_price_per_sqft,
    AVG(price_per_sqft) AS avg_price_per_sqft,
    MIN(price_per_sqft) AS min_price_per_sqft,
    MAX(price_per_sqft) AS max_price_per_sqft,
    SUM(transaction_value_aed) AS total_transaction_value_aed,
    AVG(actual_area_sqft) AS avg_size_sqft,
    MAX(date) AS latest_transaction_date
FROM real_estate_transactions
WHERE area IS NOT NULL
  AND transaction_value_aed IS NOT NULL
  AND price_per_sqft IS NOT NULL
GROUP BY
    area;

CREATE OR REPLACE VIEW monthly_trends_view AS
SELECT
    DATE_TRUNC('month', date)::date AS month_start_date,
    transaction_year,
    transaction_month,
    COUNT(*) AS transaction_count,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY transaction_value_aed)
        AS median_transaction_value_aed,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_per_sqft)
        AS median_price_per_sqft,
    AVG(price_per_sqft) AS avg_price_per_sqft,
    SUM(transaction_value_aed) AS total_transaction_value_aed,
    AVG(actual_area_sqft) AS avg_size_sqft
FROM real_estate_transactions
WHERE date IS NOT NULL
  AND transaction_value_aed IS NOT NULL
  AND price_per_sqft IS NOT NULL
GROUP BY
    DATE_TRUNC('month', date)::date,
    transaction_year,
    transaction_month;

CREATE OR REPLACE VIEW property_type_view AS
SELECT
    property_type,
    property_sub_type,
    COUNT(*) AS transaction_count,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY transaction_value_aed)
        AS median_transaction_value_aed,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_per_sqft)
        AS median_price_per_sqft,
    AVG(price_per_sqft) AS avg_price_per_sqft,
    AVG(actual_area_sqft) AS avg_size_sqft,
    SUM(transaction_value_aed) AS total_transaction_value_aed
FROM real_estate_transactions
WHERE property_type IS NOT NULL
  AND property_sub_type IS NOT NULL
  AND transaction_value_aed IS NOT NULL
  AND price_per_sqft IS NOT NULL
GROUP BY
    property_type,
    property_sub_type;

CREATE OR REPLACE VIEW outlier_properties_view AS
WITH price_distribution AS (
    SELECT
        area,
        property_type,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY price_per_sqft)
            AS area_property_median_price_per_sqft,
        percentile_cont(0.25) WITHIN GROUP (ORDER BY price_per_sqft)
            AS q1_price_per_sqft,
        percentile_cont(0.75) WITHIN GROUP (ORDER BY price_per_sqft)
            AS q3_price_per_sqft
    FROM real_estate_transactions
    WHERE area IS NOT NULL
      AND property_type IS NOT NULL
      AND price_per_sqft IS NOT NULL
    GROUP BY
        area,
        property_type
),
outlier_bounds AS (
    SELECT
        area,
        property_type,
        area_property_median_price_per_sqft,
        q1_price_per_sqft,
        q3_price_per_sqft,
        (q3_price_per_sqft - q1_price_per_sqft) AS iqr_price_per_sqft,
        (q1_price_per_sqft - 1.5 * (q3_price_per_sqft - q1_price_per_sqft))
            AS low_outlier_threshold,
        (q3_price_per_sqft + 1.5 * (q3_price_per_sqft - q1_price_per_sqft))
            AS high_outlier_threshold
    FROM price_distribution
)
SELECT
    t.transaction_id,
    t.date,
    t.area,
    t.property_type,
    t.property_sub_type,
    t.project,
    t.transaction_value_aed,
    t.actual_area_sqft,
    t.price_per_sqft,
    b.area_property_median_price_per_sqft,
    b.q1_price_per_sqft,
    b.q3_price_per_sqft,
    b.iqr_price_per_sqft,
    CASE
        WHEN b.area_property_median_price_per_sqft IS NULL
          OR b.area_property_median_price_per_sqft = 0 THEN NULL
        ELSE
            ((t.price_per_sqft - b.area_property_median_price_per_sqft)
                / b.area_property_median_price_per_sqft) * 100
    END AS deviation_from_median_pct,
    CASE
        WHEN t.price_per_sqft < b.low_outlier_threshold THEN 'low_outlier'
        WHEN t.price_per_sqft > b.high_outlier_threshold THEN 'high_outlier'
        ELSE 'normal'
    END AS outlier_status,
    CASE
        WHEN t.price_per_sqft < b.low_outlier_threshold
            THEN 'Price per sqft is much lower than similar properties in the same area and type'
        WHEN t.price_per_sqft > b.high_outlier_threshold
            THEN 'Price per sqft is much higher than similar properties in the same area and type'
        ELSE 'Price per sqft is within the expected range for similar properties in the same area and type'
    END AS outlier_reason
FROM real_estate_transactions t
JOIN outlier_bounds b
  ON t.area = b.area
 AND t.property_type = b.property_type
WHERE t.price_per_sqft IS NOT NULL;

