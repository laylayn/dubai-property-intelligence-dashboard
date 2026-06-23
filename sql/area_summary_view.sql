-- Step 4: Area-level BI summary view.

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

