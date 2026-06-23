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

