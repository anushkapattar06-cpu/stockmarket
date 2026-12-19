from uuid import uuid4
import pandas as pd
from flask import Blueprint, jsonify, request, send_file
from ..services.dataset_store import safe_filename, store
from io import BytesIO


datasets_bp = Blueprint("datasets", __name__)
ALLOWED_EXTENSIONS = {"csv", "xlsx", "xls"}


def _summary(frame):
    return {
        "columns": [str(column) for column in frame.columns],
        "row_count": int(len(frame)),
        "column_count": int(len(frame.columns)),
        "missing_cells": int(frame.isna().sum().sum()),
        "duplicate_rows": int(frame.duplicated().sum()),
        "preview": frame.head(8).astype(object).where(frame.head(8).notna(), None).to_dict(orient="records"),
    }


@datasets_bp.post("/upload")
def upload():
    uploaded = request.files.get("file")
    if not uploaded or not uploaded.filename:
        return jsonify({"error": "Choose a CSV or Excel file to upload."}), 400
    extension = uploaded.filename.rsplit(".", 1)[-1].lower() if "." in uploaded.filename else ""
    if extension not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Supported formats are CSV, XLSX, and XLS."}), 415
    try:
        frame = pd.read_csv(uploaded) if extension == "csv" else pd.read_excel(uploaded)
    except Exception as error:
        return jsonify({"error": f"Could not read dataset: {error}"}), 400
    if frame.empty or frame.shape[1] == 0:
        return jsonify({"error": "The uploaded dataset has no rows or columns."}), 400
    dataset_id = str(uuid4())
    store.put(dataset_id, frame, safe_filename(uploaded.filename))
    return jsonify({"dataset_id": dataset_id, "filename": safe_filename(uploaded.filename), **_summary(frame)})


@datasets_bp.get("/<dataset_id>")
def preview(dataset_id):
    item = store.get(dataset_id)
    if not item:
        return jsonify({"error": "Dataset not found. Upload it again to continue."}), 404
    frame = item["cleaned"] if item["cleaned"] is not None else item["frame"]
    return jsonify({"dataset_id": dataset_id, "filename": item["filename"], "is_cleaned": item["cleaned"] is not None, **_summary(frame)})


@datasets_bp.post("/<dataset_id>/clean")
def clean(dataset_id):
    item = store.get(dataset_id)
    if not item:
        return jsonify({"error": "Dataset not found. Upload it again to continue."}), 404
    frame = item["frame"].copy()
    before = len(frame)
    duplicates = int(frame.duplicated().sum())
    missing_before = int(frame.isna().sum().sum())
    frame = frame.drop_duplicates()
    missing_after_deduplication = int(frame.isna().sum().sum())
    numeric = frame.select_dtypes(include="number").columns
    other = frame.columns.difference(numeric)
    if len(numeric):
        frame[numeric] = frame[numeric].ffill().bfill()
    if len(other):
        frame[other] = frame[other].ffill().bfill()
    frame = frame.dropna().reset_index(drop=True)
    store.set_cleaned(dataset_id, frame)
    return jsonify({
        "dataset_id": dataset_id,
        "removed_duplicates": duplicates,
        "filled_missing_cells": missing_after_deduplication - int(frame.isna().sum().sum()),
        "removed_rows": before - len(frame),
        "cleaned": _summary(frame),
    })


@datasets_bp.get("/<dataset_id>/download")
def download_cleaned(dataset_id):
    item = store.get(dataset_id)
    if not item:
        return jsonify({"error": "Dataset not found. Upload it again to continue."}), 404
    frame = item["cleaned"] if item["cleaned"] is not None else item["frame"]
    output = BytesIO()
    frame.to_csv(output, index=False)
    output.seek(0)
    return send_file(output, mimetype="text/csv", as_attachment=True, download_name="cleaned-stock-dataset.csv")
