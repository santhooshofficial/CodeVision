"""
CodeVision AI — Admin Routes
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, User, Project, Execution

admin_bp = Blueprint("admin", __name__)


def require_admin(fn):
    """Decorator: restrict to admin users."""
    from functools import wraps

    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user or user.role != "admin":
            return jsonify({"error": "Admin access required"}), 403
        return fn(*args, **kwargs)

    return wrapper


@admin_bp.route("/users", methods=["GET"])
@require_admin
def list_users():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify([u.to_dict() for u in users])


@admin_bp.route("/users/<int:user_id>", methods=["DELETE"])
@require_admin
def delete_user(user_id):
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404
    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": "User deleted"})


@admin_bp.route("/analytics", methods=["GET"])
@require_admin
def analytics():
    total_users = User.query.count()
    total_projects = Project.query.count()
    total_executions = Execution.query.count()

    recent_executions = (
        Execution.query.order_by(Execution.created_at.desc()).limit(10).all()
    )

    return jsonify({
        "total_users": total_users,
        "total_projects": total_projects,
        "total_executions": total_executions,
        "recent_executions": [e.to_dict() for e in recent_executions],
    })
