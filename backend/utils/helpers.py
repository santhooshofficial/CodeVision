"""
CodeVision AI — Utility Helpers
"""

import hashlib
import uuid
import re
from datetime import datetime


def generate_id() -> str:
    return uuid.uuid4().hex[:12]


def sanitize_code(code: str) -> str:
    """Remove null bytes and limit size."""
    code = code.replace('\x00', '')
    return code[:50000]  # 50KB max


def detect_language_from_extension(filename: str) -> str:
    """Detect language from file extension."""
    ext_map = {
        '.py': 'python',
        '.js': 'javascript',
        '.ts': 'typescript',
        '.c':  'c',
        '.cpp': 'cpp', '.cc': 'cpp', '.cxx': 'cpp',
        '.java': 'java',
        '.cs': 'csharp',
        '.php': 'php',
        '.go': 'go',
        '.rs': 'rust',
        '.kt': 'kotlin',
        '.swift': 'swift',
    }
    for ext, lang in ext_map.items():
        if filename.lower().endswith(ext):
            return lang
    return 'python'


def format_execution_time(seconds: float) -> str:
    if seconds < 0.001:
        return f"{seconds * 1000000:.0f}µs"
    if seconds < 1:
        return f"{seconds * 1000:.1f}ms"
    return f"{seconds:.2f}s"
