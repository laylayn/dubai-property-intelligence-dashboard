-- Flag outlier properties by price per square foot within each area/property type.
-- Uses mean +/- 3 standard deviations as a starter rule.

CREATE OR REPLACE VIEW outlier_properties_view AS
WITH price_stats AS (
    SELECT
        area_name,
        property_type,
        AVG(price_per_sqft) AS avg_price_per_sqft,
        STDDEV(price_per_sqft) AS stddev_price_per_sqft
    FROM real_estate_transactions
    WHERE price_per_sqft IS NOT NULL
      AND area_name IS NOT NULL
    GROUP BY
        area_name,
        property_type
)
SELECT
    t.transaction_id,
    t.transaction_date,
    t.area_name,
    t.property_type,
    t.bedrooms,
    t.size_sqft,
    t.price_aed,
    t.price_per_sqft,
    s.avg_price_per_sqft,
    s.stddev_price_per_sqft,
    CASE
        WHEN t.price_per_sqft > s.avg_price_per_sqft + (3 * s.stddev_price_per_sqft) THEN 'high_outlier'
        WHEN t.price_per_sqft < s.avg_price_per_sqft - (3 * s.stddev_price_per_sqft) THEN 'low_outlier'
        ELSE 'not_outlier'
    END AS outlier_status
FROM real_estate_transactions t
JOIN price_stats s
  ON t.area_name = s.area_name
 AND COALESCE(t.property_type, '') = COALESCE(s.property_type, '')
WHERE t.price_per_sqft IS NOT NULL
  AND s.stddev_price_per_sqft IS NOT NULL;

