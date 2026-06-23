"""Run one sample price-per-square-foot prediction with the trained pipeline."""

from __future__ import annotations

import json
import os
import sys
import warnings
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))
LOCAL_CACHE_DIR = PROJECT_ROOT / ".cache"
LOCAL_CACHE_DIR.mkdir(parents=True, exist_ok=True)
(LOCAL_CACHE_DIR / "fontconfig").mkdir(parents=True, exist_ok=True)
os.environ.setdefault("XDG_CACHE_HOME", str(LOCAL_CACHE_DIR))
os.environ.setdefault("MPLCONFIGDIR", str(LOCAL_CACHE_DIR / "matplotlib"))
warnings.filterwarnings(
    "ignore",
    message="X does not have valid feature names, but LGBMRegressor was fitted with feature names",
    category=UserWarning,
)

import joblib
import pandas as pd


MODEL_FILE = PROJECT_ROOT / "models" / "lightgbm_price_model.pkl"
OUTPUT_DIR = PROJECT_ROOT / "data" / "model_outputs"
SAMPLE_PREDICTION_FILE = OUTPUT_DIR / "sample_prediction.json"

SAMPLE_INPUT = {
    "area": "Dubai Marina",
    "property_type": "Unit",
    "property_sub_type": "Flat",
    "registration_type": "Sell - Pre registration",
    "freehold_status": "Free Hold",
    "actual_area_sqft": 850.0,
    "bedrooms_numeric": 1.0,
    "transaction_year": 2026,
    "transaction_month": 6,
    "nearest_metro": "DMCC Metro Station",
    "nearest_mall": "Dubai Marina Mall",
    "nearest_landmark": "Dubai Marina",
}


def main() -> int:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    print("Running sample LightGBM price prediction")
    print("-" * 64)
    print(f"Model path: {MODEL_FILE}")

    try:
        if not MODEL_FILE.exists():
            raise FileNotFoundError(
                f"Model file not found: {MODEL_FILE}. Run the training script first."
            )

        pipeline = joblib.load(MODEL_FILE)
        sample_df = pd.DataFrame([SAMPLE_INPUT])
        prediction = float(pipeline.predict(sample_df)[0])

        result = {
            "sample_input": SAMPLE_INPUT,
            "predicted_price_per_sqft": prediction,
            "model_path": str(MODEL_FILE),
        }
        SAMPLE_PREDICTION_FILE.write_text(
            json.dumps(result, indent=2), encoding="utf-8"
        )

        print(f"Predicted price per sqft: {prediction:,.2f}")
        print(f"Saved sample prediction: {SAMPLE_PREDICTION_FILE}")
        return 0
    except Exception as exc:
        print("Sample prediction status: FAIL")
        print(f"Error: {exc}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
