from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import ModelRun
from ..services.dataset_store import store
from ..services.forecasting import ForecastError, forecast_lstm, forecast_random_forest, prepare_series, signal_for, train_lstm, train_random_forest


forecasting_bp = Blueprint("forecasting", __name__)
trained_models = {}
TRAINERS = {"random_forest": train_random_forest, "lstm": train_lstm}


@forecasting_bp.post("/train")
def train():
    payload = request.get_json(silent=True) or {}
    dataset_id = str(payload.get("dataset_id", ""))
    company = str(payload.get("company", "Custom dataset"))
    algorithm = str(payload.get("algorithm", "random_forest")).lower()
    item = store.get(dataset_id)
    if not item:
        return jsonify({"error": "Upload a dataset in this session before training."}), 404
    if algorithm not in TRAINERS:
        return jsonify({"error": "Choose Random Forest or LSTM."}), 400
    frame = item["cleaned"] if item["cleaned"] is not None else item["frame"]
    try:
        values, target_column = prepare_series(frame, target_column=payload.get("target_column"))
        model, metrics, evaluation = TRAINERS[algorithm](values)
    except ForecastError as error:
        return jsonify({"error": str(error)}), 400
    trained_models[dataset_id] = {"algorithm": algorithm, "model": model, "values": values, "metrics": metrics, "evaluation": evaluation, "target_column": target_column, "company": company}
    db.session.add(ModelRun(dataset_id=dataset_id, company=company, algorithm=algorithm, metrics=metrics))
    db.session.commit()
    return jsonify({"dataset_id": dataset_id, "algorithm": algorithm, "target_column": target_column, "metrics": metrics, "evaluation": evaluation, "observations": len(values), "data_mode": "uploaded_dataset", "message": "Metrics and actual-versus-predicted values are computed from a chronological holdout split of your uploaded data."})


@forecasting_bp.post("/predict")
def predict():
    payload = request.get_json(silent=True) or {}
    dataset_id = str(payload.get("dataset_id", ""))
    entry = trained_models.get(dataset_id)
    if not entry:
        return jsonify({"error": "Train a model on an uploaded dataset before requesting a forecast."}), 409
    try:
        horizon = int(payload.get("horizon", 5))
    except (TypeError, ValueError):
        return jsonify({"error": "Forecast horizon must be an integer from 1 to 30."}), 400
    if not 1 <= horizon <= 30:
        return jsonify({"error": "Forecast horizon must be between 1 and 30."}), 400
    model = entry["model"]
    forecasts = forecast_lstm(model, entry["values"], horizon) if entry["algorithm"] == "lstm" else forecast_random_forest(model, entry["values"], horizon)
    current_price = float(entry["values"][-1])
    residual_band = entry["metrics"]["rmse"]
    return jsonify({
        "dataset_id": dataset_id,
        "company": entry["company"],
        "algorithm": entry["algorithm"],
        "target_column": entry["target_column"],
        "current_price": current_price,
        "forecast": [{"step": index + 1, "price": round(float(price), 4), "lower": round(float(price - residual_band), 4), "upper": round(float(price + residual_band), 4)} for index, price in enumerate(forecasts)],
        "signal": signal_for(current_price, float(forecasts[-1])),
        "uncertainty_method": "One holdout RMSE on each side of the point estimate; indicative, not a statistical confidence interval.",
        "metrics": entry["metrics"],
        "data_mode": "model_prediction",
        "disclaimer": "Model output based on the uploaded historical dataset; not financial advice.",
    })


@forecasting_bp.get("/history")
def history():
    runs = ModelRun.query.order_by(ModelRun.created_at.desc()).limit(20).all()
    return jsonify({"runs": [{"id": run.id, "dataset_id": run.dataset_id, "company": run.company, "algorithm": run.algorithm, "metrics": run.metrics, "created_at": run.created_at.isoformat()} for run in runs]})
