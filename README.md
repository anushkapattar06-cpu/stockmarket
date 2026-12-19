# EquityIQ — Stock Forecasting & Investment Decision Support

A full-stack stock analysis dashboard built with React, Vite, Flask, and SQLAlchemy. It supports CSV/Excel inspection and cleaning, Random Forest and optional LSTM training, holdout evaluation, and forecasts generated only from an uploaded dataset that has been used to train a model.

> **Data transparency:** the dashboard Overview uses fixed, illustrative sample fixtures and labels them as **SAMPLE DATA**. Those values are not live exchange prices or model predictions. The Forecast Lab shows no prediction until you upload historical prices and train a model. Model output is an estimate based on your upload, not financial advice.

## Features

- Responsive dashboard with company selection for Reliance Industries, Tata Motors, TCS, Wipro, and Bajaj Finance.
- Clearly labeled sample overview chart and reference cards (not a market-data feed).
- CSV, XLSX, and XLS upload, preview, missing-cell and duplicate-row checks, cleaning, and cleaned CSV download.
- Random Forest model training and chronological holdout evaluation (MAE, RMSE, R²).
- Optional LSTM training when TensorFlow is installed; the API reports a clear message if it is unavailable.
- Multi-period forecasting, BUY/SELL/HOLD rules, and a residual-RMSE estimate band with a plain-language limitation.
- Registration and login with hashed passwords and JWT access tokens.
- SQLAlchemy database support with a MySQL connection example; SQLite is the convenient default for first-run development.
- No sentiment analysis.

## Project layout

- `frontend/` — Vite + React interface.
- `backend/` — Flask REST API, authentication, dataset and model endpoints.
- `requirements.txt` — root shortcut to the backend requirements.

## Prerequisites

- Python 3.10 or later.
- Node.js 18 or later and npm.
- MySQL 8 for a MySQL-backed deployment. MySQL is optional for local UI/API development because the API defaults to a local SQLite database.

## Run locally on Windows

Open two PowerShell terminals at the project root.

### 1. Start the Flask API

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python run.py
```

The API listens at `http://localhost:5000`. Verify it with `GET /api/health`. On first startup, tables are created automatically. For the default SQLite mode, no database setup is needed.

### 2. Start the React dashboard

In a second terminal at the project root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The Vite client calls the Flask API at `http://localhost:5000/api` by default. Change `VITE_API_URL` in `frontend/.env` if the API runs elsewhere.

### 3. Use MySQL instead of the local SQLite default

Create a MySQL database and user, then edit `backend/.env` (copied from `backend/.env.example`) and set `DATABASE_URL`, for example:

```text
mysql+pymysql://stock_user:your_password@localhost:3306/stock_forecast?charset=utf8mb4
```

Use a strong, private `SECRET_KEY` and `JWT_SECRET_KEY` in any shared or deployed environment. Never commit `.env` files. The backend creates its tables at startup; use a migration system before evolving production schemas.

### Optional: enable LSTM

TensorFlow is intentionally optional because it is a large install. To enable LSTM support, use a compatible Python environment and install:

```powershell
python -m pip install -r requirements-lstm.txt
```

This file is in `backend/`. Random Forest works with the normal requirements.

## API summary

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API status |
| GET | `/api/market/companies` | Supported company list |
| GET | `/api/market/overview?symbol=RELIANCE` | Explicitly labeled sample dashboard fixtures |
| POST | `/api/auth/register` | Register and return an access token |
| POST | `/api/auth/login` | Sign in and return an access token |
| POST | `/api/datasets/upload` | Upload CSV or Excel historical data |
| GET | `/api/datasets/<id>` | Preview dataset and quality indicators |
| POST | `/api/datasets/<id>/clean` | Remove duplicates and fill missing values forward/backward |
| GET | `/api/datasets/<id>/download` | Download the cleaned CSV (or original if not yet cleaned) |
| POST | `/api/models/train` | Train `random_forest` or `lstm` using a time-ordered holdout |
| POST | `/api/models/predict` | Forecast only after training in the current API process |
| GET | `/api/models/history` | Recent model-evaluation records from the database |

For model training, send JSON containing `dataset_id`, `algorithm`, and optionally `target_column` and `company`. For prediction, send `dataset_id` and `horizon` (1–30). A price column named `Close`, `Adj Close`, `Adj_Close`, `Closing Price`, or `Price` is detected automatically; otherwise the last numeric column is selected. You can set `target_column` explicitly.

## Data and deployment notes

- Uploaded dataset frames and trained model objects currently live in API process memory. They are lost when that process restarts and are not shared across multiple workers. The app persists user accounts and model-run metrics via the configured database. Add durable object storage, model serialization, authorization, CSRF/rate-limit controls, and database migrations before production use.
- The current market overview endpoint is a static UI fixture, not a financial-data integration. Connect a licensed market-data provider before presenting real quotes.
- Forecast uncertainty bands use one holdout RMSE on each side of the estimate. This is only an indicative error band, not a calibrated statistical confidence interval.
- Signals use explicit rules: BUY when the final forecast is more than 2.5% above the last observed price, SELL when more than 2.5% below, otherwise HOLD. They are informational and not investment advice.

## Tests and build

Backend tests:

```powershell
cd backend
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
```

Frontend production build:

```powershell
cd frontend
npm install
npm run build
```
