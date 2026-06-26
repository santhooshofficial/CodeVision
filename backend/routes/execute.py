"""
CodeVision AI — Execution Routes
"""

import time
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from models import db, Execution
from services.executor import execute_code_in_sandbox, detect_needs_stdin
from services.tracer import build_execution_trace
from services.complexity import analyze_complexity

execute_bp = Blueprint("execute", __name__)

SUPPORTED_LANGUAGES = [
    "python", "javascript", "typescript", "c", "cpp",
    "java", "csharp", "php", "go", "rust", "kotlin", "swift"
]


@execute_bp.route("", methods=["POST"])
@jwt_required()
def run_code():
    data        = request.get_json()
    code        = data.get("code", "").strip()
    language    = data.get("language", "python").lower()
    stdin_input = data.get("stdin", "")
    project_id  = data.get("project_id")

    if not code:
        return jsonify({"error": "No code provided"}), 400
    if language not in SUPPORTED_LANGUAGES:
        return jsonify({"error": f"Unsupported language: {language}"}), 400

    start = time.time()

    result = execute_code_in_sandbox(code, language, stdin_input)
    elapsed = round(time.time() - start, 4)

    try:
        trace = build_execution_trace(code, language)
    except Exception:
        trace = {"steps": [], "variables": [], "call_stack": [], "memory_map": []}

    try:
        complexity = analyze_complexity(code, language)
    except Exception:
        complexity = {"time_complexity": "O(n)", "space_complexity": "O(1)",
                      "time_explanation": "", "space_explanation": ""}

    execution_id = None
    if project_id:
        try:
            ex = Execution(
                project_id=project_id,
                output=result.get("stdout", ""),
                error=result.get("stderr", ""),
                execution_time=elapsed,
                steps=trace.get("steps"),
                variables=trace.get("variables"),
                call_stack=trace.get("call_stack"),
                memory_map=trace.get("memory_map"),
            )
            db.session.add(ex)
            db.session.commit()
            execution_id = ex.id
        except Exception:
            pass

    return jsonify({
        "execution_id":  execution_id,
        "output":        result.get("stdout", ""),
        "error":         result.get("stderr", ""),
        "execution_time": elapsed,
        "steps":         trace.get("steps", []),
        "variables":     trace.get("variables", []),
        "call_stack":    trace.get("call_stack", []),
        "memory_map":    trace.get("memory_map", []),
        "complexity":    complexity,
    })


@execute_bp.route("/check-stdin", methods=["POST"])
@jwt_required()
def check_stdin():
    """Scan code and tell the frontend if stdin is needed."""
    data     = request.get_json()
    code     = data.get("code", "")
    language = data.get("language", "python")
    result   = detect_needs_stdin(code, language)
    return jsonify(result)


@execute_bp.route("/step", methods=["POST"])
@jwt_required()
def step_execution():
    data       = request.get_json()
    exec_id    = data.get("execution_id")
    step_index = data.get("step_index", 0)
    execution  = Execution.query.get(exec_id)
    if not execution:
        return jsonify({"error": "Execution not found"}), 404
    steps = execution.steps or []
    if step_index >= len(steps):
        return jsonify({"done": True, "step": None})
    return jsonify({"done": False, "step": steps[step_index], "total_steps": len(steps)})


@execute_bp.route("/history/<int:project_id>", methods=["GET"])
@jwt_required()
def execution_history(project_id):
    execs = (
        Execution.query.filter_by(project_id=project_id)
        .order_by(Execution.created_at.desc())
        .limit(20)
        .all()
    )
    return jsonify([e.to_dict() for e in execs])
