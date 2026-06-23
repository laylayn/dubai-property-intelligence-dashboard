-- Step 4: Property type and subtype BI view.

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

