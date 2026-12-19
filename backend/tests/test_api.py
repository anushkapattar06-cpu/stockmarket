import io
import unittest
from app import create_app
from app.extensions import db


class TestConfig:
    TESTING = True
    SECRET_KEY = "test-secret-key-with-at-least-thirty-two-bytes"
    JWT_SECRET_KEY = "test-jwt-secret-key-with-at-least-thirty-two-bytes"
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    MAX_CONTENT_LENGTH = 12 * 1024 * 1024
    UPLOAD_FOLDER = "/tmp/equityiq-test-uploads"
    CORS_ORIGINS = ["http://localhost:5173"]


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(TestConfig)
        self.context = self.app.app_context()
        self.context.push()
        db.create_all()
        self.client = self.app.test_client()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.context.pop()

    def test_sample_dashboard_is_labeled(self):
        response = self.client.get("/api/market/overview?symbol=TCS")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["data_mode"], "sample")
        self.assertIn("no live prices", response.json["notice"])

    def test_prediction_requires_a_trained_uploaded_dataset(self):
        response = self.client.post("/api/models/predict", json={"dataset_id": "missing", "horizon": 5})
        self.assertEqual(response.status_code, 409)
        self.assertIn("Train a model", response.json["error"])

    def test_dataset_upload_preview_clean_download(self):
        csv = b"Date,Close\n2025-01-01,10\n2025-01-02,\n2025-01-02,\n2025-01-03,12\n"
        response = self.client.post("/api/datasets/upload", data={"file": (io.BytesIO(csv), "prices.csv")}, content_type="multipart/form-data")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["missing_cells"], 2)
        self.assertGreaterEqual(response.json["duplicate_rows"], 0)
        dataset_id = response.json["dataset_id"]
        cleaned = self.client.post(f"/api/datasets/{dataset_id}/clean")
        self.assertEqual(cleaned.status_code, 200)
        self.assertEqual(cleaned.json["cleaned"]["missing_cells"], 0)
        download = self.client.get(f"/api/datasets/{dataset_id}/download")
        self.assertEqual(download.status_code, 200)
        self.assertIn(b"Close", download.data)

    def test_train_and_predict_use_uploaded_prices(self):
        csv = "Date,Close\n" + "".join(f"2025-01-{index + 1:02d},{100 + index * 1.7 + (index % 4)}\n" for index in range(40))
        uploaded = self.client.post("/api/datasets/upload", data={"file": (io.BytesIO(csv.encode()), "history.csv")}, content_type="multipart/form-data")
        dataset_id = uploaded.json["dataset_id"]
        trained = self.client.post("/api/models/train", json={"dataset_id": dataset_id, "algorithm": "random_forest", "target_column": "Close"})
        self.assertEqual(trained.status_code, 200, trained.json)
        self.assertEqual(trained.json["data_mode"], "uploaded_dataset")
        self.assertEqual(len(trained.json["evaluation"]["actual"]), len(trained.json["evaluation"]["predicted"]))
        self.assertGreater(len(trained.json["evaluation"]["actual"]), 0)
        prediction = self.client.post("/api/models/predict", json={"dataset_id": dataset_id, "horizon": 3})
        self.assertEqual(prediction.status_code, 200, prediction.json)
        self.assertEqual(len(prediction.json["forecast"]), 3)
        self.assertEqual(prediction.json["data_mode"], "model_prediction")

    def test_registration_and_login(self):
        registered = self.client.post("/api/auth/register", json={"name": "Test User", "email": "test@example.com", "password": "password123"})
        self.assertEqual(registered.status_code, 201)
        self.assertIn("access_token", registered.json)
        logged_in = self.client.post("/api/auth/login", json={"email": "test@example.com", "password": "password123"})
        self.assertEqual(logged_in.status_code, 200)


if __name__ == "__main__":
    unittest.main()
