"""
CodeVision AI — PDF Report Generation Route
"""

import os
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from services.pdf_service import generate_pdf_report

pdf_bp = Blueprint("pdf", __name__)

PDF_DIR = os.path.join(os.path.dirname(__file__), "..", "static", "reports")
os.makedirs(PDF_DIR, exist_ok=True)


@pdf_bp.route("/generate", methods=["POST"])
@jwt_required()
def generate_pdf():
    """Generate a full PDF execution report."""
    data = request.get_json()

    pdf_path = generate_pdf_report(
        code=data.get("code", ""),
        language=data.get("language", "python"),
        output=data.get("output", ""),
        steps=data.get("steps", []),
        variables=data.get("variables", []),
        call_stack=data.get("call_stack", []),
        complexity=data.get("complexity", {}),
        explanation=data.get("explanation", ""),
        flowchart=data.get("flowchart", ""),
        output_dir=PDF_DIR,
    )

    pdf_url = f"/static/reports/{os.path.basename(pdf_path)}"
    return jsonify({"pdf_url": pdf_url})
