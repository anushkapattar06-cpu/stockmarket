from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from .config import Config
from .extensions import db


def create_app(config_object=Config):
    app = Flask(__name__)
    app.config.from_object(config_object)
    CORS(app, resources={r"/api/*": {"origins": "*"}})                                
    db.init_app(app)
    JWTManager(app)

    from . import models  # noqa: F401
    from .routes.auth import auth_bp
    from .routes.market import market_bp
    from .routes.datasets import datasets_bp
    from .routes.forecasting import forecasting_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(market_bp, url_prefix="/api/market")
    app.register_blueprint(datasets_bp, url_prefix="/api/datasets")
    app.register_blueprint(forecasting_bp, url_prefix="/api/models")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "stock-forecast-api"})

    @app.errorhandler(413)
    def too_large(_error):
        return jsonify({"error": "Upload exceeds the 12 MB limit."}), 413

    return app
