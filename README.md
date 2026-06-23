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
- `data/processed/model_ready_transactions.csv`: filtered dataset for first-pass model training.
- `data/processed/cleaning_report.json`: machine-readable cleaning metrics and validation details.
- `data/processed/cleaning_summary.txt`: readable summary of row counts, removed records, quality flags, and numeric statistics.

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

## PostgreSQL Troubleshooting

- `createdb: command not found`: Postgres.app command-line tools are not on your `PATH`. In Postgres.app, open the documentation/help for command-line tools and add the app's `bin` directory to your shell profile, then reopen the terminal.
- `connection refused`: PostgreSQL is not running. Open Postgres.app and start the server, then rerun the command.
- `database "dubai_property_db" does not exist`: create it with `createdb dubai_property_db`.
- `role/user does not exist`: your `DATABASE_URL` is using a PostgreSQL user that does not exist. For Postgres.app, use `DATABASE_URL=postgresql+psycopg2:///dubai_property_db` so it connects as your macOS user.
