-- Area-level median prices and transaction summaries.
-- PostgreSQL template using percentile_cont for median values.

CREATE OR REPLACE VIEW area_summary_view AS
SELECT
    area_name,
    property_type,
    COUNT(*) AS transaction_count,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_aed) AS median_price_aed,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_per_sqft) AS median_price_per_sqft,
    AVG(price_aed) AS avg_price_aed,
    AVG(price_per_sqft) AS avg_price_per_sqft,
    MIN(transaction_date) AS first_transaction_date,
    MAX(transaction_date) AS latest_transaction_date
FROM real_estate_transactions
WHERE price_aed IS NOT NULL
  AND price_per_sqft IS NOT NULL
  AND area_name IS NOT NULL
GROUP BY
    area_name,
    property_type;

