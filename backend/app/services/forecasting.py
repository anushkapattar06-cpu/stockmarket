from datetime import datetime, timezone
import importlib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


class ForecastError(ValueError):
    pass


def prepare_series(frame, date_column=None, target_column=None):
    if target_column and target_column not in frame.columns:
        raise ForecastError(f"Target column '{target_column}' was not found.")
    if not target_column:
        candidates = ["close", "adj close", "adj_close", "closing price", "price"]
        target_column = next((c for c in frame.columns if str(c).strip().lower() in candidates), None)
    if not target_column:
        numeric = frame.select_dtypes(include="number").columns.tolist()
        if not numeric:
            raise ForecastError("No numeric price column found. Select a numeric target column.")
        target_column = numeric[-1]
    values = pd.to_numeric(frame[target_column], errors="coerce").dropna().to_numpy(dtype=float)
    if len(values) < 24:
        raise ForecastError("At least 24 valid price observations are required for training.")
    if not np.isfinite(values).all():
        raise ForecastError("Price values must be finite numbers.")
    return values, target_column


def _supervised(values, window=12):
    x, y = [], []
    for index in range(window, len(values)):
        x.append(values[index - window:index])
        y.append(values[index])
    return np.asarray(x), np.asarray(y)


def train_random_forest(values):
    x, y = _supervised(values)
    split = max(1, int(len(x) * 0.8))
    if len(x) - split < 2:
        raise ForecastError("Not enough holdout observations for reliable evaluation.")
    model = RandomForestRegressor(n_estimators=180, max_depth=8, min_samples_leaf=2, random_state=42)
    model.fit(x[:split], y[:split])
    actual = y[split:]
    predicted = model.predict(x[split:])
    metrics = {
        "mae": float(mean_absolute_error(actual, predicted)),
        "rmse": float(np.sqrt(mean_squared_error(actual, predicted))),
        "r2": float(r2_score(actual, predicted)) if len(actual) > 1 else None,
    }
    evaluation = {"actual": actual.astype(float).tolist(), "predicted": predicted.astype(float).tolist()}
    return model, metrics, evaluation


def train_lstm(values):
    try:
        keras = importlib.import_module("tensorflow.keras")
        layers = importlib.import_module("tensorflow.keras.layers")
        Sequential = keras.Sequential
        LSTM, Dense, Input = layers.LSTM, layers.Dense, layers.Input
        from sklearn.preprocessing import MinMaxScaler
    except ImportError as error:
        raise ForecastError("LSTM support is unavailable. Install the optional TensorFlow dependency listed in requirements-lstm.txt.") from error
    scaler = MinMaxScaler()
    scaled = scaler.fit_transform(values.reshape(-1, 1)).ravel()
    x, y = _supervised(scaled)
    x = x.reshape((x.shape[0], x.shape[1], 1))
    split = max(1, int(len(x) * 0.8))
    if len(x) - split < 2:
        raise ForecastError("Not enough holdout observations for reliable evaluation.")
    model = Sequential([Input(shape=(x.shape[1], 1)), LSTM(32), Dense(16, activation="relu"), Dense(1)])
    model.compile(optimizer="adam", loss="mean_squared_error")
    model.fit(x[:split], y[:split], epochs=35, batch_size=16, verbose=0)
    actual = scaler.inverse_transform(y[split:].reshape(-1, 1)).ravel()
    predicted = scaler.inverse_transform(model.predict(x[split:], verbose=0)).ravel()
    metrics = {
        "mae": float(mean_absolute_error(actual, predicted)),
        "rmse": float(np.sqrt(mean_squared_error(actual, predicted))),
        "r2": float(r2_score(actual, predicted)) if len(actual) > 1 else None,
    }
    evaluation = {"actual": actual.astype(float).tolist(), "predicted": predicted.astype(float).tolist()}
    return {"model": model, "scaler": scaler}, metrics, evaluation


def forecast_random_forest(model, values, horizon):
    history = list(values[-12:])
    results = []
    for _ in range(horizon):
        next_value = float(model.predict(np.asarray(history[-12:]).reshape(1, -1))[0])
        results.append(next_value)
        history.append(next_value)
    return results


def forecast_lstm(bundle, values, horizon):
    model, scaler = bundle["model"], bundle["scaler"]
    history = list(scaler.transform(values[-12:].reshape(-1, 1)).ravel())
    results = []
    for _ in range(horizon):
        prediction = float(model.predict(np.asarray(history[-12:]).reshape(1, 12, 1), verbose=0)[0][0])
        results.append(prediction)
        history.append(prediction)
    return scaler.inverse_transform(np.asarray(results).reshape(-1, 1)).ravel().tolist()


def signal_for(last_price, predicted_price):
    change = (predicted_price - last_price) / last_price if last_price else 0
    if change > 0.025:
        return "BUY"
    if change < -0.025:
        return "SELL"
    return "HOLD"
