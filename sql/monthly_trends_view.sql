-- Monthly transaction trends by area and property type.

CREATE OR REPLACE VIEW monthly_trends_view AS
SELECT
    DATE_TRUNC('month', transaction_date)::date AS transaction_month,
    area_name,
    property_type,
    COUNT(*) AS transaction_count,
    SUM(price_aed) AS total_sales_aed,
    AVG(price_aed) AS avg_price_aed,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_aed) AS median_price_aed,
    AVG(price_per_sqft) AS avg_price_per_sqft
FROM real_estate_transactions
WHERE transaction_date IS NOT NULL
  AND price_aed IS NOT NULL
GROUP BY
    DATE_TRUNC('month', transaction_date)::date,
    area_name,
    property_type;

