-- Step 4: Monthly trend BI view.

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

