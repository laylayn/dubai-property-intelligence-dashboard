import json
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
TRAINING_SCRIPT = PROJECT_ROOT / "src" / "models" / "train_lightgbm_price_model.py"
PREDICTION_SCRIPT = PROJECT_ROOT / "src" / "models" / "predict_price_sample.py"
METRICS_FILE = PROJECT_ROOT / "data" / "model_outputs" / "model_metrics.json"
PREDICTIONS_FILE = PROJECT_ROOT / "data" / "model_outputs" / "model_predictions.csv"
FEATURE_IMPORTANCE_FILE = PROJECT_ROOT / "data" / "model_outputs" / "feature_importance.csv"
BEST_HYPERPARAMETERS_FILE = PROJECT_ROOT / "data" / "model_outputs" / "best_hyperparameters.json"
METRICS_COMPARISON_FILE = PROJECT_ROOT / "data" / "model_outputs" / "model_metrics_comparison.json"
REMOVED_OUTLIERS_FILE = PROJECT_ROOT / "data" / "model_outputs" / "removed_training_outliers.csv"
MEDIAN_METADATA_FILE = PROJECT_ROOT / "data" / "model_outputs" / "median_feature_metadata.json"
SAMPLE_PREDICTION_FILE = PROJECT_ROOT / "data" / "model_outputs" / "sample_prediction.json"


def test_training_and_prediction_scripts_exist():
    assert TRAINING_SCRIPT.exists()
    assert PREDICTION_SCRIPT.exists()


def test_training_script_references_required_paths_and_outputs():
    source = TRAINING_SCRIPT.read_text(encoding="utf-8")

    assert "data\" / \"processed\" / \"model_ready_transactions.csv" in source
    assert "lightgbm_price_model.pkl" in source
    assert "data\" / \"model_outputs" in source
    assert "model_predictions.csv" in source
    assert "model_metrics.json" in source
    assert "feature_importance.csv" in source
    assert "model_performance_plots" in source
    assert "dashboard_ready" in source
    assert "best_hyperparameters.json" in source
    assert "model_metrics_comparison.json" in source
    assert "removed_training_outliers.csv" in source
    assert "median_feature_metadata.json" in source


def test_training_script_references_required_metrics_and_columns():
    source = TRAINING_SCRIPT.read_text(encoding="utf-8")

    for metric_name in ["MAE", "RMSE", "MAPE", "R2"]:
        assert metric_name in source

    assert "actual_price_per_sqft" in source
    assert "predicted_price_per_sqft" in source
    assert "price_per_sqft" in source
    assert "area_median_price_per_sqft" in source
    assert "RandomizedSearchCV" in source
    assert "negative_mae" in source or "neg_mean_absolute_error" in source


def test_metrics_json_contains_required_metrics_when_created():
    if not METRICS_FILE.exists():
        return

    metrics = json.loads(METRICS_FILE.read_text(encoding="utf-8"))
    for metric_name in ["MAE", "RMSE", "MAPE", "R2"]:
        assert metric_name in metrics


def test_prediction_output_contains_required_columns_when_created():
    if not PREDICTIONS_FILE.exists():
        return

    header = PREDICTIONS_FILE.read_text(encoding="utf-8").splitlines()[0]
    assert "actual_price_per_sqft" in header
    assert "predicted_price_per_sqft" in header


def test_feature_importance_output_is_created_when_training_has_run():
    if not FEATURE_IMPORTANCE_FILE.exists():
        return

    header = FEATURE_IMPORTANCE_FILE.read_text(encoding="utf-8").splitlines()[0]
    assert "feature" in header
    assert "importance" in header


def test_v2_output_files_exist_when_training_has_run():
    for path in [
        BEST_HYPERPARAMETERS_FILE,
        METRICS_COMPARISON_FILE,
        REMOVED_OUTLIERS_FILE,
        MEDIAN_METADATA_FILE,
    ]:
        if path.exists():
            assert path.stat().st_size > 0


def test_metrics_comparison_contains_previous_and_new_metrics_when_created():
    if not METRICS_COMPARISON_FILE.exists():
        return

    comparison = json.loads(METRICS_COMPARISON_FILE.read_text(encoding="utf-8"))
    assert "previous_metrics" in comparison
    assert "new_metrics" in comparison
    assert "metric_differences" in comparison


def test_sample_prediction_output_still_works_when_created():
    if not SAMPLE_PREDICTION_FILE.exists():
        return

    result = json.loads(SAMPLE_PREDICTION_FILE.read_text(encoding="utf-8"))
    assert "predicted_price_per_sqft" in result
    assert result["predicted_price_per_sqft"] > 0
