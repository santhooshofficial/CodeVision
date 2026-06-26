"""
CodeVision AI — Video Generation Route
Generates MP4 execution videos using MoviePy + FFmpeg
"""

import os
from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, Video, Execution
from services.video_service import generate_execution_video
from services.audio_service import generate_voice_narration

video_bp = Blueprint("video", __name__)

VIDEO_DIR = os.path.join(os.path.dirname(__file__), "..", "static", "videos")
AUDIO_DIR = os.path.join(os.path.dirname(__file__), "..", "static", "audio")

os.makedirs(VIDEO_DIR, exist_ok=True)
os.makedirs(AUDIO_DIR, exist_ok=True)


@video_bp.route("/generate", methods=["POST"])
@jwt_required()
def generate_video():
    """Generate an execution walkthrough MP4 video."""
    data = request.get_json()
    execution_id = data.get("execution_id")
    project_id = data.get("project_id")
    code = data.get("code", "")
    language = data.get("language", "python")

    execution = Execution.query.get(execution_id) if execution_id else None

    video_path, duration = generate_execution_video(
        code=code,
        language=language,
        steps=execution.steps if execution else [],
        variables=execution.variables if execution else [],
        output_dir=VIDEO_DIR,
    )

    video_url = f"/static/videos/{os.path.basename(video_path)}"

    video_record = Video(
        project_id=project_id,
        video_url=video_url,
        duration=duration,
    )
    db.session.add(video_record)
    db.session.commit()

    return jsonify({
        "video_id": video_record.id,
        "video_url": video_url,
        "duration": duration,
    })


@video_bp.route("/narrate", methods=["POST"])
@jwt_required()
def narrate():
    """Generate AI voice narration audio."""
    data = request.get_json()
    text = data.get("text", "")
    language = data.get("language", "en")

    if not text:
        return jsonify({"error": "No text provided"}), 400

    audio_path = generate_voice_narration(text, language, AUDIO_DIR)
    audio_url = f"/static/audio/{os.path.basename(audio_path)}"

    return jsonify({"audio_url": audio_url})
