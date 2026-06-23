-- Step 4: Price-per-square-foot outlier view using median and IQR.
-- Outliers are compared against similar transactions in the same area
-- and property_type.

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

