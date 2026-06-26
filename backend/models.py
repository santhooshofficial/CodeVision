"""
CodeVision AI — SQLAlchemy Models
"""

from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default="student")  # student | admin
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)

    projects = db.relationship("Project", backref="user", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat(),
        }


class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    project_name = db.Column(db.String(200), nullable=False)
    language = db.Column(db.String(50), nullable=False)
    code = db.Column(db.Text, nullable=False, default="")
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    executions = db.relationship("Execution", backref="project", lazy=True, cascade="all, delete-orphan")
    videos = db.relationship("Video", backref="project", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "project_name": self.project_name,
            "language": self.language,
            "code": self.code,
            "description": self.description,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }


class Execution(db.Model):
    __tablename__ = "executions"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)
    output = db.Column(db.Text)
    error = db.Column(db.Text)
    execution_time = db.Column(db.Float)
    steps = db.Column(db.JSON)          # Step-by-step execution trace
    variables = db.Column(db.JSON)      # Variable state at each step
    call_stack = db.Column(db.JSON)     # Call stack trace
    memory_map = db.Column(db.JSON)     # Memory visualization data
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "output": self.output,
            "error": self.error,
            "execution_time": self.execution_time,
            "steps": self.steps,
            "variables": self.variables,
            "call_stack": self.call_stack,
            "memory_map": self.memory_map,
            "created_at": self.created_at.isoformat(),
        }


class Video(db.Model):
    __tablename__ = "videos"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)
    video_url = db.Column(db.String(500))
    audio_url = db.Column(db.String(500))
    duration = db.Column(db.Float)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "video_url": self.video_url,
            "audio_url": self.audio_url,
            "duration": self.duration,
            "created_at": self.created_at.isoformat(),
        }
