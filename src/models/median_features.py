"""Leakage-safe median price feature engineering for model pipelines."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin


class MedianPriceFeatureEngineer(BaseEstimator, TransformerMixin):
    """Add median price features learned from training data only.

    This transformer is designed to live inside an sklearn Pipeline. During
    ``fit`` it receives only the training fold and target values. During
    ``transform`` it applies the learned mappings to train, validation, test,
    and sample prediction rows without recalculating medians from those rows.
    """

    def __init__(
        self,
        area_column: str = "area",
        subtype_column: str = "property_sub_type",
    ) -> None:
        self.area_column = area_column
        self.subtype_column = subtype_column

    @staticmethod
    def _normalize(series: pd.Series) -> pd.Series:
        return series.fillna("Unknown").astype(str).str.strip().replace("", "Unknown")

    @staticmethod
    def _tuple_key(area: Any, subtype: Any) -> str:
        return f"{area}||{subtype}"

    def fit(self, X: pd.DataFrame, y: pd.Series | np.ndarray):
        frame = X.copy()
        target = pd.Series(y, index=frame.index, name="target")
        frame[self.area_column] = self._normalize(frame[self.area_column])
        frame[self.subtype_column] = self._normalize(frame[self.subtype_column])
        frame["target"] = target

        self.global_median_ = float(frame["target"].median())
        self.area_medians_ = (
            frame.groupby(self.area_column)["target"].median().astype(float).to_dict()
        )
        self.subtype_medians_ = (
            frame.groupby(self.subtype_column)["target"].median().astype(float).to_dict()
        )
        area_subtype = frame.groupby([self.area_column, self.subtype_column])[
            "target"
        ].median()
        self.area_subtype_medians_ = {
            self._tuple_key(area, subtype): float(value)
            for (area, subtype), value in area_subtype.items()
        }
        self.area_transaction_counts_ = (
            frame.groupby(self.area_column).size().astype(int).to_dict()
        )
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        transformed = X.copy()
        area = self._normalize(transformed[self.area_column])
        subtype = self._normalize(transformed[self.subtype_column])
        area_subtype_keys = [
            self._tuple_key(area_value, subtype_value)
            for area_value, subtype_value in zip(area, subtype)
        ]

        transformed["area_median_price_per_sqft"] = area.map(
            self.area_medians_
        ).fillna(self.global_median_)
        transformed["property_sub_type_median_price_per_sqft"] = subtype.map(
            self.subtype_medians_
        ).fillna(self.global_median_)
        transformed["area_subtype_median_price_per_sqft"] = pd.Series(
            area_subtype_keys, index=transformed.index
        ).map(self.area_subtype_medians_).fillna(self.global_median_)
        transformed["area_transaction_count"] = area.map(
            self.area_transaction_counts_
        ).fillna(0)
        return transformed

    def get_metadata(self) -> dict[str, Any]:
        """Return JSON-serializable learned mappings for auditability."""
        return {
            "global_median_price_per_sqft": self.global_median_,
            "area_medians": self.area_medians_,
            "property_sub_type_medians": self.subtype_medians_,
            "area_subtype_medians": self.area_subtype_medians_,
            "area_transaction_counts": self.area_transaction_counts_,
            "features_created": [
                "area_median_price_per_sqft",
                "property_sub_type_median_price_per_sqft",
                "area_subtype_median_price_per_sqft",
                "area_transaction_count",
            ],
        }

