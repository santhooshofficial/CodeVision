"""
CodeVision AI — AI Features Routes
Explanation, quiz generation, bug detection, optimization, complexity
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from services.ai_service import (
    explain_code,
    detect_bugs,
    suggest_optimizations,
    generate_quiz,
    generate_interview_questions,
    analyze_code_complexity,
)

ai_bp = Blueprint("ai", __name__)


@ai_bp.route("/explain", methods=["POST"])
@jwt_required()
def explain():
    """Explain code at beginner / intermediate / expert level."""
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "python")
    level = data.get("level", "beginner")  # beginner | intermediate | expert

    if not code:
        return jsonify({"error": "No code provided"}), 400

    explanation = explain_code(code, language, level)
    return jsonify({"explanation": explanation, "level": level})


@ai_bp.route("/bugs", methods=["POST"])
@jwt_required()
def bugs():
    """Detect bugs and suggest fixes."""
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "python")

    if not code:
        return jsonify({"error": "No code provided"}), 400

    result = detect_bugs(code, language)
    return jsonify(result)


@ai_bp.route("/optimize", methods=["POST"])
@jwt_required()
def optimize():
    """Suggest code optimizations."""
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "python")

    if not code:
        return jsonify({"error": "No code provided"}), 400

    suggestions = suggest_optimizations(code, language)
    return jsonify({"suggestions": suggestions})


@ai_bp.route("/complexity", methods=["POST"])
@jwt_required()
def complexity():
    """Analyze time and space complexity."""
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "python")

    if not code:
        return jsonify({"error": "No code provided"}), 400

    result = analyze_code_complexity(code, language)
    return jsonify(result)


@ai_bp.route("/quiz", methods=["POST"])
@jwt_required()
def quiz():
    """Generate MCQ quiz from code."""
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "python")
    count = data.get("count", 5)

    if not code:
        return jsonify({"error": "No code provided"}), 400

    questions = generate_quiz(code, language, count)
    return jsonify({"questions": questions})


@ai_bp.route("/interview", methods=["POST"])
@jwt_required()
def interview():
    """Generate interview questions from code."""
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "python")

    if not code:
        return jsonify({"error": "No code provided"}), 400

    questions = generate_interview_questions(code, language)
    return jsonify({"questions": questions})
