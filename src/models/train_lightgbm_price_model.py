"""Train the improved LightGBM residential price-per-square-foot model."""

from __future__ import annotations

import json
import os
import shutil
import sys
import warnings
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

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
import lightgbm as lgb
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import RandomizedSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from src.models.median_features import MedianPriceFeatureEngineer


INPUT_FILE = PROJECT_ROOT / "data" / "processed" / "model_ready_transactions.csv"
MODEL_DIR = PROJECT_ROOT / "models"
MODEL_ARCHIVE_DIR = MODEL_DIR / "archive"
OUTPUT_DIR = PROJECT_ROOT / "data" / "model_outputs"
OUTPUT_ARCHIVE_DIR = OUTPUT_DIR / "archive"
PLOTS_DIR = OUTPUT_DIR / "model_performance_plots"
DASHBOARD_READY_DIR = OUTPUT_DIR / "dashboard_ready"

MODEL_FILE = MODEL_DIR / "lightgbm_price_model.pkl"
PREDICTIONS_FILE = OUTPUT_DIR / "model_predictions.csv"
METRICS_FILE = OUTPUT_DIR / "model_metrics.json"
FEATURE_IMPORTANCE_FILE = OUTPUT_DIR / "feature_importance.csv"
SUMMARY_FILE = OUTPUT_DIR / "model_summary.txt"
PREDICTED_VS_ACTUAL_PLOT = PLOTS_DIR / "predicted_vs_actual.png"
RESIDUAL_DISTRIBUTION_PLOT = PLOTS_DIR / "residual_distribution.png"
TOP_FEATURE_IMPORTANCE_PLOT = PLOTS_DIR / "top_feature_importance.png"
PERFORMANCE_CARDS_FILE = DASHBOARD_READY_DIR / "model_performance_cards.json"
PRICE_PREDICTOR_SAMPLE_FILE = DASHBOARD_READY_DIR / "price_predictor_sample_result.json"
FEATURE_IMPORTANCE_TOP10_FILE = DASHBOARD_READY_DIR / "feature_importance_top10.json"

REMOVED_OUTLIERS_FILE = OUTPUT_DIR / "removed_training_outliers.csv"
OUTLIER_FILTER_REPORT_FILE = OUTPUT_DIR / "training_outlier_filter_report.json"
OUTLIER_FILTER_SUMMARY_FILE = OUTPUT_DIR / "training_outlier_filter_summary.txt"
MEDIAN_FEATURE_METADATA_FILE = OUTPUT_DIR / "median_feature_metadata.json"
BEST_HYPERPARAMETERS_FILE = OUTPUT_DIR / "best_hyperparameters.json"
METRICS_COMPARISON_FILE = OUTPUT_DIR / "model_metrics_comparison.json"
ERROR_BY_AREA_FILE = OUTPUT_DIR / "error_by_area.csv"
ERROR_BY_SUBTYPE_FILE = OUTPUT_DIR / "error_by_property_sub_type.csv"
WORST_PREDICTIONS_FILE = OUTPUT_DIR / "worst_predictions.csv"

TARGET_COLUMN = "price_per_sqft"
MODEL_NAME = "LightGBMRegressor"
MODEL_VERSION = "v2_residential_outlier_filtered_tuned_medians"
RANDOM_STATE = 42
MIN_SUBTYPE_ROWS_FOR_OUTLIER_FILTER = 100
MAX_TUNING_ROWS = 30_000
TUNING_ITERATIONS = 10

CATEGORICAL_FEATURES = [
    "area",
    "property_type",
    "property_sub_type",
    "registration_type",
    "freehold_status",
    "nearest_metro",
    "nearest_mall",
    "nearest_landmark",
]
BASE_NUMERIC_FEATURES = [
    "actual_area_sqft",
    "bedrooms_numeric",
    "transaction_year",
    "transaction_month",
]
MEDIAN_NUMERIC_FEATURES = [
    "area_median_price_per_sqft",
    "property_sub_type_median_price_per_sqft",
    "area_subtype_median_price_per_sqft",
    "area_transaction_count",
]
NUMERIC_FEATURES = BASE_NUMERIC_FEATURES + MEDIAN_NUMERIC_FEATURES
FEATURE_LIST = CATEGORICAL_FEATURES + BASE_NUMERIC_FEATURES
MODEL_FEATURE_LIST = CATEGORICAL_FEATURES + NUMERIC_FEATURES

PREDICTION_CONTEXT_COLUMNS = [
    "transaction_id",
    "date",
    "area",
    "property_type",
    "property_sub_type",
    "actual_area_sqft",
    "bedrooms_numeric",
    "transaction_year",
    "transaction_month",
]
REQUIRED_COLUMNS = PREDICTION_CONTEXT_COLUMNS + [
    "registration_type",
    "freehold_status",
    "nearest_metro",
    "nearest_mall",
    "nearest_landmark",
    TARGET_COLUMN,
]


def ensure_output_dirs() -> None:
    for directory in [
        MODEL_DIR,
        MODEL_ARCHIVE_DIR,
        OUTPUT_DIR,
        OUTPUT_ARCHIVE_DIR,
        PLOTS_DIR,
        DASHBOARD_READY_DIR,
    ]:
        directory.mkdir(parents=True, exist_ok=True)


def load_json(path: Path) -> dict[str, Any] | None:
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def archive_existing_outputs() -> tuple[str, dict[str, Any] | None]:
    """Archive the current model and metrics before writing v2 outputs."""
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    previous_metrics = load_json(METRICS_FILE)

    if MODEL_FILE.exists():
        shutil.copy2(
            MODEL_FILE,
            MODEL_ARCHIVE_DIR / f"{timestamp}_lightgbm_price_model.pkl",
        )
    if METRICS_FILE.exists():
        shutil.copy2(
            METRICS_FILE,
            OUTPUT_ARCHIVE_DIR / f"{timestamp}_model_metrics.json",
        )
    return timestamp, previous_metrics


def load_model_ready_data(input_file: Path = INPUT_FILE) -> pd.DataFrame:
    if not input_file.exists():
        raise FileNotFoundError(
            f"Model-ready input file not found: {input_file}. Run Step 2 first."
        )
    return pd.read_csv(input_file)


def validate_required_columns(df: pd.DataFrame) -> None:
    missing_columns = [column for column in REQUIRED_COLUMNS if column not in df.columns]
    if missing_columns:
        raise ValueError(
            "Model-ready CSV is missing required columns: "
            + ", ".join(missing_columns)
        )


def clean_modeling_subset(df: pd.DataFrame) -> pd.DataFrame:
    modeling_df = df[REQUIRED_COLUMNS].copy()
    for column in BASE_NUMERIC_FEATURES + [TARGET_COLUMN]:
        modeling_df[column] = pd.to_numeric(modeling_df[column], errors="coerce")
    for column in CATEGORICAL_FEATURES:
        modeling_df[column] = modeling_df[column].fillna("Unknown").astype(str)
        modeling_df[column] = modeling_df[column].str.strip().replace("", "Unknown")

    valid_mask = (
        modeling_df[TARGET_COLUMN].notna()
        & (modeling_df[TARGET_COLUMN] > 0)
        & modeling_df["actual_area_sqft"].notna()
        & (modeling_df["actual_area_sqft"] > 0)
    )
    return modeling_df.loc[valid_mask].copy()


def filter_training_outliers(
    train_df: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.DataFrame, dict[str, Any]]:
    """Remove extreme target outliers from the training fold only."""
    working = train_df.copy()
    global_low = float(working[TARGET_COLUMN].quantile(0.01))
    global_high = float(working[TARGET_COLUMN].quantile(0.99))
    subtype_counts = working["property_sub_type"].value_counts(dropna=False)
    subtype_thresholds: dict[str, dict[str, float | int]] = {}

    for subtype, count in subtype_counts.items():
        subtype_text = str(subtype)
        if count >= MIN_SUBTYPE_ROWS_FOR_OUTLIER_FILTER:
            subtype_values = working.loc[
                working["property_sub_type"] == subtype, TARGET_COLUMN
            ]
            low = float(subtype_values.quantile(0.01))
            high = float(subtype_values.quantile(0.99))
        else:
            low = global_low
            high = global_high
        subtype_thresholds[subtype_text] = {
            "row_count": int(count),
            "low": low,
            "high": high,
            "source": "property_sub_type" if count >= MIN_SUBTYPE_ROWS_FOR_OUTLIER_FILTER else "global",
        }

    thresholds = working["property_sub_type"].astype(str).map(subtype_thresholds)
    lows = thresholds.map(lambda item: item["low"])
    highs = thresholds.map(lambda item: item["high"])
    keep_mask = working[TARGET_COLUMN].between(lows, highs, inclusive="both")

    filtered = working.loc[keep_mask].copy()
    removed = working.loc[~keep_mask].copy()
    removed["outlier_filter_low_threshold"] = lows.loc[~keep_mask].to_numpy()
    removed["outlier_filter_high_threshold"] = highs.loc[~keep_mask].to_numpy()

    report = {
        "rows_before_filtering": int(len(working)),
        "rows_after_filtering": int(len(filtered)),
        "rows_removed": int(len(removed)),
        "global_thresholds": {"low": global_low, "high": global_high},
        "min_subtype_rows_for_subtype_thresholds": MIN_SUBTYPE_ROWS_FOR_OUTLIER_FILTER,
        "subtype_level_thresholds": subtype_thresholds,
        "removed_rows_by_property_sub_type": removed["property_sub_type"]
        .value_counts()
        .sort_index()
        .astype(int)
        .to_dict(),
    }
    return filtered, removed, report


def write_outlier_filter_summary(report: dict[str, Any]) -> str:
    lines = [
        "Training Outlier Filter Summary",
        "=" * 52,
        f"Rows before filtering: {report['rows_before_filtering']}",
        f"Rows after filtering: {report['rows_after_filtering']}",
        f"Rows removed: {report['rows_removed']}",
        "Global thresholds:",
        f"- Low: {report['global_thresholds']['low']:,.4f}",
        f"- High: {report['global_thresholds']['high']:,.4f}",
        "",
        "Removed rows by property_sub_type:",
    ]
    for subtype, count in report["removed_rows_by_property_sub_type"].items():
        lines.append(f"- {subtype}: {count}")
    return "\n".join(lines) + "\n"


def build_model_pipeline(model_params: dict[str, Any] | None = None) -> Pipeline:
    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="constant", fill_value="Unknown")),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=True)),
        ]
    )
    numeric_pipeline = Pipeline(steps=[("imputer", SimpleImputer(strategy="median"))])
    preprocessor = ColumnTransformer(
        transformers=[
            ("categorical", categorical_pipeline, CATEGORICAL_FEATURES),
            ("numeric", numeric_pipeline, NUMERIC_FEATURES),
        ],
        remainder="drop",
    )
    params = {
        "n_estimators": 500,
        "learning_rate": 0.05,
        "num_leaves": 31,
        "random_state": RANDOM_STATE,
        "n_jobs": -1,
        "verbosity": -1,
    }
    if model_params:
        params.update(model_params)

    return Pipeline(
        steps=[
            ("median_features", MedianPriceFeatureEngineer()),
            ("preprocessor", preprocessor),
            ("model", lgb.LGBMRegressor(**params)),
        ]
    )


def tune_hyperparameters(train_df: pd.DataFrame, y_train: pd.Series) -> dict[str, Any]:
    """Tune on up to 30,000 filtered training rows using 3-fold CV."""
    if len(train_df) > MAX_TUNING_ROWS:
        tune_df = train_df.sample(MAX_TUNING_ROWS, random_state=RANDOM_STATE)
        tune_y = y_train.loc[tune_df.index]
    else:
        tune_df = train_df
        tune_y = y_train

    param_distributions = {
        "model__n_estimators": [300, 500, 700, 900],
        "model__learning_rate": [0.03, 0.05, 0.07, 0.1],
        "model__num_leaves": [15, 31, 47, 63],
        "model__max_depth": [-1, 6, 8, 10, 12],
        "model__min_child_samples": [10, 20, 40, 60, 100],
        "model__subsample": [0.75, 0.85, 0.95, 1.0],
        "model__colsample_bytree": [0.75, 0.85, 0.95, 1.0],
        "model__reg_alpha": [0.0, 0.01, 0.1, 0.5],
        "model__reg_lambda": [0.0, 0.1, 0.5, 1.0, 2.0],
    }
    search = RandomizedSearchCV(
        estimator=build_model_pipeline(),
        param_distributions=param_distributions,
        n_iter=TUNING_ITERATIONS,
        scoring="neg_mean_absolute_error",
        cv=3,
        random_state=RANDOM_STATE,
        n_jobs=1,
        verbose=1,
    )
    search.fit(tune_df[FEATURE_LIST], tune_y)

    best_params = {
        key.replace("model__", ""): value for key, value in search.best_params_.items()
    }
    result = {
        "best_hyperparameters": best_params,
        "cv_best_score_negative_mae": float(search.best_score_),
        "cv_best_mae": float(-search.best_score_),
        "tuning_rows": int(len(tune_df)),
        "cv_folds": 3,
        "n_iter": TUNING_ITERATIONS,
        "random_state": RANDOM_STATE,
    }
    BEST_HYPERPARAMETERS_FILE.write_text(
        json.dumps(result, indent=2), encoding="utf-8"
    )
    return result


def mean_absolute_percentage_error_safe(y_true, y_pred: np.ndarray) -> float:
    y_true_array = np.asarray(y_true, dtype=float)
    y_pred_array = np.asarray(y_pred, dtype=float)
    non_zero_mask = y_true_array != 0
    return float(
        np.mean(
            np.abs(
                (y_true_array[non_zero_mask] - y_pred_array[non_zero_mask])
                / y_true_array[non_zero_mask]
            )
        )
        * 100
    )


def build_metrics(y_test, predictions, train_rows: int, test_rows: int) -> dict[str, Any]:
    return {
        "MAE": float(mean_absolute_error(y_test, predictions)),
        "RMSE": float(np.sqrt(mean_squared_error(y_test, predictions))),
        "MAPE": mean_absolute_percentage_error_safe(y_test, predictions),
        "R2": float(r2_score(y_test, predictions)),
        "train_rows": int(train_rows),
        "test_rows": int(test_rows),
        "target": TARGET_COLUMN,
        "model_name": MODEL_NAME,
        "model_version": MODEL_VERSION,
        "training_date": datetime.now(timezone.utc).isoformat(),
        "feature_list": FEATURE_LIST,
        "engineered_feature_list": MEDIAN_NUMERIC_FEATURES,
    }


def build_prediction_output(test_df, y_test, predictions) -> pd.DataFrame:
    output = test_df[PREDICTION_CONTEXT_COLUMNS].copy()
    output["actual_price_per_sqft"] = y_test.to_numpy()
    output["predicted_price_per_sqft"] = predictions
    output["residual"] = output["actual_price_per_sqft"] - output["predicted_price_per_sqft"]
    output["absolute_error"] = output["residual"].abs()
    output["absolute_percentage_error"] = (
        output["absolute_error"] / output["actual_price_per_sqft"]
    ) * 100
    output["error_band"] = pd.cut(
        output["absolute_percentage_error"],
        bins=[-np.inf, 10, 20, 35, np.inf],
        labels=["0-10%", "10-20%", "20-35%", "35%+"],
    ).astype(str)
    return output


def get_feature_importance(pipeline: Pipeline) -> pd.DataFrame:
    preprocessor = pipeline.named_steps["preprocessor"]
    model = pipeline.named_steps["model"]
    feature_names = preprocessor.get_feature_names_out()
    importance_df = pd.DataFrame(
        {"feature": feature_names, "importance": model.feature_importances_}
    )
    importance_df = importance_df.sort_values("importance", ascending=False).reset_index(drop=True)
    importance_df["rank"] = np.arange(1, len(importance_df) + 1)
    return importance_df[["rank", "feature", "importance"]]


def build_metrics_comparison(
    previous_metrics: dict[str, Any] | None,
    new_metrics: dict[str, Any],
) -> dict[str, Any]:
    metric_names = ["MAE", "RMSE", "MAPE", "R2"]
    differences: dict[str, Any] = {}
    for metric in metric_names:
        if previous_metrics and metric in previous_metrics:
            difference = float(new_metrics[metric] - previous_metrics[metric])
            improved = difference > 0 if metric == "R2" else difference < 0
            differences[metric] = {
                "previous": float(previous_metrics[metric]),
                "new": float(new_metrics[metric]),
                "difference_new_minus_previous": difference,
                "improved": bool(improved),
            }
        else:
            differences[metric] = {
                "previous": None,
                "new": float(new_metrics[metric]),
                "difference_new_minus_previous": None,
                "improved": None,
            }

    comparison = {
        "previous_metrics": previous_metrics,
        "new_metrics": new_metrics,
        "metric_differences": differences,
    }
    METRICS_COMPARISON_FILE.write_text(json.dumps(comparison, indent=2), encoding="utf-8")
    return comparison


def save_error_diagnostics(predictions_df: pd.DataFrame) -> None:
    area_errors = (
        predictions_df.groupby("area")
        .agg(
            transaction_count=("transaction_id", "count"),
            mae=("absolute_error", "mean"),
            mape=("absolute_percentage_error", "mean"),
            rmse=("residual", lambda values: float(np.sqrt(np.mean(np.square(values))))),
        )
        .reset_index()
        .sort_values("mae", ascending=False)
    )
    subtype_errors = (
        predictions_df.groupby("property_sub_type")
        .agg(
            transaction_count=("transaction_id", "count"),
            mae=("absolute_error", "mean"),
            mape=("absolute_percentage_error", "mean"),
            rmse=("residual", lambda values: float(np.sqrt(np.mean(np.square(values))))),
        )
        .reset_index()
        .sort_values("mae", ascending=False)
    )
    area_errors.to_csv(ERROR_BY_AREA_FILE, index=False)
    subtype_errors.to_csv(ERROR_BY_SUBTYPE_FILE, index=False)
    predictions_df.sort_values(
        "absolute_percentage_error", ascending=False
    ).head(100).to_csv(WORST_PREDICTIONS_FILE, index=False)


def save_plots(predictions_df: pd.DataFrame, feature_importance_df: pd.DataFrame) -> None:
    plt.figure(figsize=(8, 6))
    plt.scatter(
        predictions_df["actual_price_per_sqft"],
        predictions_df["predicted_price_per_sqft"],
        alpha=0.35,
        s=12,
    )
    min_value = min(
        predictions_df["actual_price_per_sqft"].min(),
        predictions_df["predicted_price_per_sqft"].min(),
    )
    max_value = max(
        predictions_df["actual_price_per_sqft"].max(),
        predictions_df["predicted_price_per_sqft"].max(),
    )
    plt.plot([min_value, max_value], [min_value, max_value], color="red", linewidth=2)
    plt.xlabel("Actual price per sqft")
    plt.ylabel("Predicted price per sqft")
    plt.title("Predicted vs Actual Price per Sqft")
    plt.tight_layout()
    plt.savefig(PREDICTED_VS_ACTUAL_PLOT, dpi=160)
    plt.close()

    plt.figure(figsize=(8, 6))
    plt.hist(predictions_df["residual"], bins=60, color="#2f6f73", alpha=0.85)
    plt.axvline(0, color="red", linewidth=2)
    plt.xlabel("Residual")
    plt.ylabel("Transaction count")
    plt.title("Residual Distribution")
    plt.tight_layout()
    plt.savefig(RESIDUAL_DISTRIBUTION_PLOT, dpi=160)
    plt.close()

    top_features = feature_importance_df.head(20).sort_values("importance")
    plt.figure(figsize=(10, 8))
    plt.barh(top_features["feature"], top_features["importance"], color="#4d7c8a")
    plt.xlabel("Importance")
    plt.title("Top Feature Importances")
    plt.tight_layout()
    plt.savefig(TOP_FEATURE_IMPORTANCE_PLOT, dpi=160)
    plt.close()


def save_dashboard_ready_files(metrics, predictions_df, feature_importance_df) -> None:
    PERFORMANCE_CARDS_FILE.write_text(
        json.dumps(
            {
                "model_name": metrics["model_name"],
                "model_version": metrics["model_version"],
                "target": metrics["target"],
                "cards": [
                    {"label": "MAE", "value": metrics["MAE"]},
                    {"label": "RMSE", "value": metrics["RMSE"]},
                    {"label": "MAPE", "value": metrics["MAPE"]},
                    {"label": "R2", "value": metrics["R2"]},
                    {"label": "Train Rows", "value": metrics["train_rows"]},
                    {"label": "Test Rows", "value": metrics["test_rows"]},
                ],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    PRICE_PREDICTOR_SAMPLE_FILE.write_text(
        json.dumps(predictions_df.head(1).to_dict(orient="records")[0], indent=2, default=str),
        encoding="utf-8",
    )
    FEATURE_IMPORTANCE_TOP10_FILE.write_text(
        json.dumps(feature_importance_df.head(10).to_dict(orient="records"), indent=2),
        encoding="utf-8",
    )


def write_model_summary(metrics, comparison, filter_report, tuning_result) -> str:
    lines = [
        "LightGBM Price Prediction Model Summary",
        "=" * 52,
        f"Model: {metrics['model_name']}",
        f"Version: {metrics['model_version']}",
        f"Target: {metrics['target']}",
        f"Training date: {metrics['training_date']}",
        "",
        "Model v2 improvements:",
        "- Removed extreme price_per_sqft outliers from training only.",
        "- Added median price features fitted inside the sklearn pipeline.",
        "- Tuned LightGBM hyperparameters with 3-fold cross-validation.",
        "",
        "Training outlier filter:",
        f"- Rows before filtering: {filter_report['rows_before_filtering']}",
        f"- Rows after filtering: {filter_report['rows_after_filtering']}",
        f"- Rows removed: {filter_report['rows_removed']}",
        "",
        "Train/test split:",
        f"- Train rows after filtering: {metrics['train_rows']}",
        f"- Test rows unchanged: {metrics['test_rows']}",
        "- Split: 80% train, 20% test",
        "- random_state: 42",
        "",
        "Metrics:",
        f"- MAE: {metrics['MAE']:,.4f}",
        f"- RMSE: {metrics['RMSE']:,.4f}",
        f"- MAPE: {metrics['MAPE']:,.4f}%",
        f"- R2: {metrics['R2']:,.4f}",
        "",
        "Best hyperparameters:",
        json.dumps(tuning_result["best_hyperparameters"], indent=2),
        f"CV best MAE: {tuning_result['cv_best_mae']:,.4f}",
        "",
        "Metric comparison:",
    ]
    for metric, result in comparison["metric_differences"].items():
        lines.append(
            f"- {metric}: previous={result['previous']}, new={result['new']}, "
            f"difference={result['difference_new_minus_previous']}, improved={result['improved']}"
        )
    lines.extend(
        [
            "",
            "Saved outputs:",
            f"- Model: {MODEL_FILE}",
            f"- Predictions: {PREDICTIONS_FILE}",
            f"- Metrics: {METRICS_FILE}",
            f"- Metric comparison: {METRICS_COMPARISON_FILE}",
            f"- Feature importance: {FEATURE_IMPORTANCE_FILE}",
            f"- Removed training outliers: {REMOVED_OUTLIERS_FILE}",
            f"- Median feature metadata: {MEDIAN_FEATURE_METADATA_FILE}",
            f"- Best hyperparameters: {BEST_HYPERPARAMETERS_FILE}",
            f"- Error by area: {ERROR_BY_AREA_FILE}",
            f"- Error by property subtype: {ERROR_BY_SUBTYPE_FILE}",
            f"- Worst predictions: {WORST_PREDICTIONS_FILE}",
            f"- Plots: {PLOTS_DIR}",
            f"- Dashboard JSON: {DASHBOARD_READY_DIR}",
        ]
    )
    return "\n".join(lines) + "\n"


def print_metric_comparison(comparison: dict[str, Any]) -> None:
    print("\nMetric comparison")
    print("-" * 64)
    for metric, result in comparison["metric_differences"].items():
        print(
            f"{metric}: old={result['previous']}, new={result['new']}, "
            f"diff={result['difference_new_minus_previous']}, improved={result['improved']}"
        )
    lower_better = ["MAE", "RMSE", "MAPE"]
    for metric in lower_better:
        improved = comparison["metric_differences"][metric]["improved"]
        print(f"{metric} improved: {improved}")
    print(f"R2 improved: {comparison['metric_differences']['R2']['improved']}")


def main() -> int:
    ensure_output_dirs()

    print("Training improved LightGBM price_per_sqft model")
    print("-" * 64)
    print(f"Input file: {INPUT_FILE}")

    try:
        archive_timestamp, previous_metrics = archive_existing_outputs()
        print(f"Archived previous outputs timestamp: {archive_timestamp}")

        df = load_model_ready_data()
        validate_required_columns(df)
        modeling_df = clean_modeling_subset(df)
        train_df, test_df = train_test_split(
            modeling_df,
            test_size=0.2,
            random_state=RANDOM_STATE,
        )

        train_filtered_df, removed_outliers_df, filter_report = filter_training_outliers(
            train_df
        )
        y_train_filtered = train_filtered_df[TARGET_COLUMN]
        y_test = test_df[TARGET_COLUMN]

        removed_outliers_df.to_csv(REMOVED_OUTLIERS_FILE, index=False)
        OUTLIER_FILTER_REPORT_FILE.write_text(
            json.dumps(filter_report, indent=2), encoding="utf-8"
        )
        OUTLIER_FILTER_SUMMARY_FILE.write_text(
            write_outlier_filter_summary(filter_report), encoding="utf-8"
        )

        tuning_result = tune_hyperparameters(train_filtered_df, y_train_filtered)
        best_params = tuning_result["best_hyperparameters"]
        pipeline = build_model_pipeline(best_params)
        pipeline.fit(train_filtered_df[FEATURE_LIST], y_train_filtered)
        predictions = pipeline.predict(test_df[FEATURE_LIST])

        metrics = build_metrics(
            y_test,
            predictions,
            train_rows=len(train_filtered_df),
            test_rows=len(test_df),
        )
        predictions_df = build_prediction_output(test_df, y_test, predictions)
        feature_importance_df = get_feature_importance(pipeline)
        comparison = build_metrics_comparison(previous_metrics, metrics)

        median_metadata = pipeline.named_steps["median_features"].get_metadata()
        MEDIAN_FEATURE_METADATA_FILE.write_text(
            json.dumps(median_metadata, indent=2), encoding="utf-8"
        )
        save_error_diagnostics(predictions_df)
        joblib.dump(pipeline, MODEL_FILE)
        predictions_df.to_csv(PREDICTIONS_FILE, index=False)
        METRICS_FILE.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
        feature_importance_df.to_csv(FEATURE_IMPORTANCE_FILE, index=False)
        SUMMARY_FILE.write_text(
            write_model_summary(metrics, comparison, filter_report, tuning_result),
            encoding="utf-8",
        )
        save_plots(predictions_df, feature_importance_df)
        save_dashboard_ready_files(metrics, predictions_df, feature_importance_df)

        print("\nTraining outlier filtering")
        print("-" * 64)
        print(f"Rows before filtering: {filter_report['rows_before_filtering']}")
        print(f"Rows after filtering: {filter_report['rows_after_filtering']}")
        print(f"Rows removed: {filter_report['rows_removed']}")
        print(
            "Global thresholds: "
            f"low={filter_report['global_thresholds']['low']:,.4f}, "
            f"high={filter_report['global_thresholds']['high']:,.4f}"
        )

        print("\nBest hyperparameters")
        print("-" * 64)
        print(json.dumps(tuning_result, indent=2))

        print("\nNew metrics")
        print("-" * 64)
        print(f"Train rows: {metrics['train_rows']}")
        print(f"Test rows: {metrics['test_rows']}")
        print(f"MAE: {metrics['MAE']:,.4f}")
        print(f"RMSE: {metrics['RMSE']:,.4f}")
        print(f"MAPE: {metrics['MAPE']:,.4f}%")
        print(f"R2: {metrics['R2']:,.4f}")
        print_metric_comparison(comparison)

        print("\nSaved outputs")
        print("-" * 64)
        for path in [
            MODEL_FILE,
            PREDICTIONS_FILE,
            METRICS_FILE,
            METRICS_COMPARISON_FILE,
            FEATURE_IMPORTANCE_FILE,
            SUMMARY_FILE,
            REMOVED_OUTLIERS_FILE,
            OUTLIER_FILTER_REPORT_FILE,
            OUTLIER_FILTER_SUMMARY_FILE,
            MEDIAN_FEATURE_METADATA_FILE,
            BEST_HYPERPARAMETERS_FILE,
            ERROR_BY_AREA_FILE,
            ERROR_BY_SUBTYPE_FILE,
            WORST_PREDICTIONS_FILE,
            PREDICTED_VS_ACTUAL_PLOT,
            RESIDUAL_DISTRIBUTION_PLOT,
            TOP_FEATURE_IMPORTANCE_PLOT,
            PERFORMANCE_CARDS_FILE,
            PRICE_PREDICTOR_SAMPLE_FILE,
            FEATURE_IMPORTANCE_TOP10_FILE,
        ]:
            print(path)

        print("\nTop 10 feature importances")
        print("-" * 64)
        print(feature_importance_df.head(10).to_string(index=False))
        return 0
    except Exception as exc:
        print("Training status: FAIL")
        print(f"Error: {exc}")
        return 1


if __name__ == "__main__":
    sys.exit(main())

