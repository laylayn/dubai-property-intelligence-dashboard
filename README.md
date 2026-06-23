# Dubai Property Dashboard

Project scaffold for cleaning Dubai Land Department transaction data, analyzing it with SQL, training a LightGBM price model, and preparing final dashboard outputs.

## Folder Structure

- `data/raw/`: place raw downloaded DLD transaction CSV files here.
- `data/processed/`: save cleaned datasets here after notebook or pipeline processing.
- `data/model_outputs/`: save model outputs, prediction CSVs, metrics, and evaluation exports here.
- `notebooks/`: exploratory and modeling notebooks.
- `sql/`: database table and view templates.
- `dashboard/`: Power BI dashboard assets and exported screenshots.
- `models/`: trained model artifacts.

## Expected Generated Files

- Save the trained LightGBM model later as `models/lightgbm_price_model.pkl`.
- Save the final Power BI file later as `dashboard/powerbi_dashboard.pbix`.

These generated files are intentionally not included in the repository scaffold.

## Getting Started

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
jupyter notebook
```

## Step 2: Data Cleaning

Place the raw Dubai Land Department transaction CSV here:

```text
data/raw/transactions-2026-06-23.csv
```

Run the cleaning script from the project root:

```bash
python src/data/clean_transactions.py
```

The script does not modify the raw CSV. It generates:

- `data/processed/cleaned_transactions.csv`: full cleaned dataset for dashboard analysis, including quality flags.
- `data/processed/model_ready_transactions.csv`: residential-only dataset for first-pass price prediction modeling.
- `data/processed/excluded_non_residential_transactions.csv`: rows excluded from the residential model-ready dataset for review.
- `data/processed/cleaning_report.json`: machine-readable cleaning metrics and validation details.
- `data/processed/cleaning_summary.txt`: readable summary of row counts, removed records, quality flags, and numeric statistics.
- `data/processed/residential_filter_report.json`: machine-readable report showing included and excluded rows for the residential ML filter.
- `data/processed/residential_filter_summary.txt`: readable summary of the residential ML filter.

The full cleaned dataset is kept for BI analysis because the dashboard should still show the wider market. The model-ready dataset is residential-only because the ML model is focused on residential property price prediction for a Bayut/dubizzle-style dashboard. Residential model rows keep `data_quality_flag = ok`, valid price and area values, and residential-style property sub-types such as flats, apartments, hotel apartments, villas, attached villas, and townhouses.

## Step 3: Load Cleaned Data Into PostgreSQL

Docker is optional for this project. The recommended beginner-friendly macOS setup is Postgres.app.

### Option A: Postgres.app on macOS

Install and open Postgres.app, then start the PostgreSQL server from the app.

Create the project database:

```bash
createdb dubai_property_db
```

Create a local `.env` file in the project root:

```bash
cp .env.example .env
```

For Postgres.app, make sure `.env` contains:

```text
DATABASE_URL=postgresql+psycopg2:///dubai_property_db
```

Load the cleaned CSV into the single main table, `real_estate_transactions`:

```bash
.venv/bin/python src/db/load_cleaned_to_postgres.py --replace
```

Use `--replace` during development when you want to drop and reload the table from `data/processed/cleaned_transactions.csv`.

### Option B: Docker PostgreSQL

The included `docker-compose.yml` is optional. Use it only if you already use Docker:

```bash
docker compose up -d
```

For Docker, set `.env` to:

```text
DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/dubai_property_db
```

## Step 4: Create SQL Views for BI

Create the BI views:

```bash
.venv/bin/python src/db/create_views.py
```

The view definitions live in `sql/`:

- `area_summary_view.sql`: area-level transaction value, price per square foot, and size summaries.
- `monthly_trends_view.sql`: monthly transaction trends for dashboard time-series visuals.
- `property_type_view.sql`: property type and subtype summaries.
- `outlier_properties_view.sql`: price-per-square-foot outliers using median and IQR logic.
- `create_all_views.sql`: combined SQL file for creating all BI views.

Validate the database and export sample view data:

```bash
.venv/bin/python src/db/check_database.py
```

The validation script prints PASS/FAIL checks and saves sample CSVs in `data/processed/sql_view_samples/`.

## Step 5: LightGBM Price Prediction Model

Train a residential price prediction model for the Bayut/dubizzle-style dashboard experience. The model predicts `price_per_sqft` using the residential-only model-ready dataset from Step 2:

```text
data/processed/model_ready_transactions.csv
```

The first model uses these features when available:

- Categorical: `area`, `property_type`, `property_sub_type`, `registration_type`, `freehold_status`, `nearest_metro`, `nearest_mall`, `nearest_landmark`
- Numeric: `actual_area_sqft`, `bedrooms_numeric`, `transaction_year`, `transaction_month`

The training script uses an 80% train and 20% test split with `random_state=42`, a scikit-learn preprocessing pipeline, one-hot encoding for categorical features, median imputation for numeric features, and `LightGBMRegressor` for prediction.

Run training:

```bash
.venv/bin/python src/models/train_lightgbm_price_model.py
```

Run one sample prediction:

```bash
.venv/bin/python src/models/predict_price_sample.py
```

Evaluation metrics:

- MAE: average absolute price-per-square-foot error.
- RMSE: root mean squared price-per-square-foot error.
- MAPE: average absolute percentage error.
- R2: explained variance score.

Generated model outputs:

- `models/lightgbm_price_model.pkl`: trained preprocessing and LightGBM pipeline.
- `data/model_outputs/model_predictions.csv`: test-set predictions, residuals, and error bands.
- `data/model_outputs/model_metrics.json`: model metrics and training metadata.
- `data/model_outputs/feature_importance.csv`: feature importances after preprocessing.
- `data/model_outputs/model_summary.txt`: readable model summary.
- `data/model_outputs/model_performance_plots/predicted_vs_actual.png`: predicted vs actual plot.
- `data/model_outputs/model_performance_plots/residual_distribution.png`: residual distribution plot.
- `data/model_outputs/model_performance_plots/top_feature_importance.png`: top feature importance plot.
- `data/model_outputs/dashboard_ready/model_performance_cards.json`: dashboard cards for the Model Performance page.
- `data/model_outputs/dashboard_ready/price_predictor_sample_result.json`: sample result for the Price Predictor UI.
- `data/model_outputs/dashboard_ready/feature_importance_top10.json`: top 10 features for dashboard charts.
- `data/model_outputs/sample_prediction.json`: output from the sample prediction utility.

### Model v2 Improvements

The current training script improves the first LightGBM model in three practical ways:

- Extreme `price_per_sqft` outliers are removed only from the model training fold. They remain in `data/processed/cleaned_transactions.csv`, BI views, and outlier analysis outputs.
- Median price features are fitted on the training data only to avoid leakage, then applied to train, test, and sample prediction rows. These include area median price per sqft, property subtype median price per sqft, area-subtype median price per sqft, and area transaction count.
- LightGBM hyperparameters are tuned with 3-fold cross-validation using negative MAE. If the training set is large, tuning uses a random sample of up to 30,000 rows, then the final model is trained on the full filtered training set.

Additional v2 outputs:

- `models/archive/`: archived previous model files.
- `data/model_outputs/archive/`: archived previous metrics files.
- `data/model_outputs/removed_training_outliers.csv`: rows removed from model training only.
- `data/model_outputs/training_outlier_filter_report.json`: machine-readable outlier filter report.
- `data/model_outputs/training_outlier_filter_summary.txt`: readable outlier filter summary.
- `data/model_outputs/median_feature_metadata.json`: fitted median feature mappings.
- `data/model_outputs/best_hyperparameters.json`: tuned LightGBM parameters and CV score.
- `data/model_outputs/model_metrics_comparison.json`: previous metrics, new metrics, and improvement flags.
- `data/model_outputs/error_by_area.csv`: test error grouped by area.
- `data/model_outputs/error_by_property_sub_type.csv`: test error grouped by property subtype.
- `data/model_outputs/worst_predictions.csv`: highest-error test predictions.

## PostgreSQL Troubleshooting

- `createdb: command not found`: Postgres.app command-line tools are not on your `PATH`. In Postgres.app, open the documentation/help for command-line tools and add the app's `bin` directory to your shell profile, then reopen the terminal.
- `connection refused`: PostgreSQL is not running. Open Postgres.app and start the server, then rerun the command.
- `database "dubai_property_db" does not exist`: create it with `createdb dubai_property_db`.
- `role/user does not exist`: your `DATABASE_URL` is using a PostgreSQL user that does not exist. For Postgres.app, use `DATABASE_URL=postgresql+psycopg2:///dubai_property_db` so it connects as your macOS user.
