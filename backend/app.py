"""
CodeVision AI — Flask Backend
Main application entry point
"""

import os
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from dotenv import load_dotenv

from models import db
from routes.auth import auth_bp
from routes.execute import execute_bp
from routes.projects import projects_bp
from routes.ai_features import ai_bp
from routes.video import video_bp
from routes.pdf_report import pdf_bp
from routes.admin import admin_bp
from routes.flowchart import flowchart_bp

load_dotenv()


def create_app():
    app = Flask(__name__)

    # ── Configuration ──────────────────────────────────────────────────────────
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev-secret-key")
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "jwt-dev-secret")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL", "sqlite:///codevision.db"
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = 86400  # 24 hours

    # ── Extensions ─────────────────────────────────────────────────────────────
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    db.init_app(app)
    JWTManager(app)
    Migrate(app, db)

    # ── Blueprints ─────────────────────────────────────────────────────────────
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(execute_bp, url_prefix="/api/execute")
    app.register_blueprint(projects_bp, url_prefix="/api/projects")
    app.register_blueprint(ai_bp, url_prefix="/api/ai")
    app.register_blueprint(video_bp, url_prefix="/api/video")
    app.register_blueprint(pdf_bp, url_prefix="/api/pdf")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(flowchart_bp, url_prefix="/api/flowchart")

    # ── Health Check ───────────────────────────────────────────────────────────
    @app.route("/api/health")
    def health():
        return {"status": "ok", "version": "1.0.0"}

    return app


app = create_app()

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True, host="0.0.0.0", port=5000)
