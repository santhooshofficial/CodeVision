"""
CodeVision AI — Flowchart Generator Route
Converts source code into Mermaid.js flowchart syntax
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from services.flowchart_service import generate_flowchart_from_code

flowchart_bp = Blueprint("flowchart", __name__)


@flowchart_bp.route("", methods=["POST"])
@jwt_required()
def generate_flowchart():
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "python")

    if not code:
        return jsonify({"error": "No code provided"}), 400

    mermaid_chart = generate_flowchart_from_code(code, language)
    return jsonify({"mermaid": mermaid_chart, "language": language})
