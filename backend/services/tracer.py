"""
CodeVision AI — Execution Tracer
Full step-by-step trace with deep condition + comparison analysis.
"""

import sys
import io
import ast
import copy
import re
from typing import Dict, Any, Optional, List

MAX_STEPS = 300


def build_execution_trace(code: str, language: str) -> Dict[str, Any]:
    if language == "python":
        return _trace_python(code)
    else:
        return _simple_trace(code)


# ── AST helpers ──────────────────────────────────────────────────────────────

def _safe_unparse(node) -> str:
    try:
        return ast.unparse(node)
    except Exception:
        return "?"


def _eval_safe(expr: str, local_vars: dict):
    """Safely evaluate an expression string using local_vars."""
    try:
        safe = {}
        for k, v in local_vars.items():
            try:
                safe[k] = eval(v) if isinstance(v, str) else v
            except Exception:
                pass
        return eval(expr, {"__builtins__": {}, "len": len, "range": range}, safe)
    except Exception:
        return None


def _repr_val(val) -> str:
    if val is None:
        return "None"
    return repr(val)


# ── Comparison extraction ────────────────────────────────────────────────────

def _extract_comparisons(cond_expr: str, local_vars: dict) -> List[dict]:
    """
    Parse a condition expression and extract every comparison pair.
    e.g. "s[start] != s[end]" → [{ left: "s[start]", left_val: "'m'",
                                    op: "!=", right: "s[end]", right_val: "'m'",
                                    result: False }]
    """
    comparisons = []
    try:
        tree = ast.parse(cond_expr, mode='eval')
    except Exception:
        return comparisons

    safe_locals = {}
    for k, v in local_vars.items():
        try:
            safe_locals[k] = eval(v) if isinstance(v, str) else v
        except Exception:
            pass

    def collect(node):
        if isinstance(node, ast.Compare):
            left_node = node.left
            for op_node, right_node in zip(node.ops, node.comparators):
                left_expr  = _safe_unparse(left_node)
                right_expr = _safe_unparse(right_node)
                op_str     = _op_symbol(op_node)

                # Evaluate each side
                left_val  = _eval_node(left_node,  safe_locals)
                right_val = _eval_node(right_node, safe_locals)

                # Evaluate the whole comparison
                result = None
                try:
                    result = eval(
                        f"__l {op_str} __r",
                        {"__builtins__": {}},
                        {"__l": left_val, "__r": right_val}
                    )
                except Exception:
                    pass

                comparisons.append({
                    "left_expr":  left_expr,
                    "left_val":   _repr_val(left_val),
                    "op":         op_str,
                    "right_expr": right_expr,
                    "right_val":  _repr_val(right_val),
                    "result":     None if result is None else bool(result),
                    "result_str": str(result) if result is not None else None,
                })
                left_node = right_node  # chain: a < b < c

        # Recurse into BoolOp (and/or)
        if isinstance(node, ast.BoolOp):
            for v in node.values:
                collect(v)
        # Recurse into UnaryOp (not)
        if isinstance(node, ast.UnaryOp):
            collect(node.operand)

    collect(tree.body)
    return comparisons


def _eval_node(node, safe_locals: dict):
    try:
        expr = _safe_unparse(node)
        return eval(expr, {"__builtins__": {}, "len": len, "range": range, "abs": abs}, safe_locals)
    except Exception:
        return None


def _op_symbol(op_node) -> str:
    return {
        ast.Eq:    "==",
        ast.NotEq: "!=",
        ast.Lt:    "<",
        ast.LtE:   "<=",
        ast.Gt:    ">",
        ast.GtE:   ">=",
        ast.In:    "in",
        ast.NotIn: "not in",
        ast.Is:    "is",
        ast.IsNot: "is not",
    }.get(type(op_node), "?")


# ── Condition extraction ─────────────────────────────────────────────────────

def _extract_condition_info(code: str, lineno: int, local_vars: dict) -> Optional[dict]:
    try:
        lines = code.split("\n")
        if lineno < 1 or lineno > len(lines):
            return None

        line = lines[lineno - 1].strip()

        cond_type = None
        cond_expr = None

        if line.startswith("if ") and line.endswith(":"):
            cond_type = "if"
            cond_expr = line[3:-1].strip()
        elif line.startswith("elif ") and line.endswith(":"):
            cond_type = "elif"
            cond_expr = line[5:-1].strip()
        elif line.startswith("while ") and line.endswith(":"):
            cond_type = "while"
            cond_expr = line[6:-1].strip()
        elif line.startswith("for ") and " in " in line and line.endswith(":"):
            cond_type = "for"
            inner = line[4:-1]
            parts = inner.split(" in ", 1)
            if len(parts) == 2:
                cond_expr = f"{parts[0].strip()} in {parts[1].strip()}"

        if not cond_type or not cond_expr:
            return None

        # Involved variables
        involved_vars = [
            v for v in local_vars
            if re.search(r'\b' + re.escape(v) + r'\b', cond_expr)
        ]

        # Evaluate condition result
        result      = None
        result_str  = None
        evaluated   = cond_expr

        try:
            safe = {}
            for k, v in local_vars.items():
                try:
                    safe[k] = eval(v) if isinstance(v, str) else v
                except Exception:
                    pass

            if cond_type != "for":
                result     = eval(cond_expr, {"__builtins__": {}, "len": len}, safe)
                result_str = str(result)

                # Substituted expression
                substituted = cond_expr
                for var in sorted(involved_vars, key=len, reverse=True):
                    val = local_vars.get(var, "?")
                    substituted = re.sub(
                        r'\b' + re.escape(var) + r'\b',
                        str(val), substituted
                    )
                evaluated = substituted
        except Exception:
            pass

        # Deep comparison extraction
        comparisons = []
        if cond_type != "for":
            comparisons = _extract_comparisons(cond_expr, local_vars)

        return {
            "type":          cond_type,
            "expression":    cond_expr,
            "evaluated":     evaluated,
            "result":        result_str,
            "result_bool":   bool(result) if result is not None else None,
            "involved_vars": involved_vars,
            "comparisons":   comparisons,   # ← NEW
        }
    except Exception:
        return None


def _is_safe_repr(v: str) -> bool:
    try:
        ast.parse(v, mode='eval')
        return True
    except Exception:
        return False


# ── Python tracer ────────────────────────────────────────────────────────────

def _trace_python(code: str) -> Dict[str, Any]:
    steps = []
    memory_counter = [0x1000]

    def tracer(frame, event, arg):
        if len(steps) >= MAX_STEPS:
            return None
        if frame.f_code.co_filename != "<codevision>":
            return tracer
        if event not in ("line", "call", "return"):
            return tracer

        lineno = frame.f_lineno
        local_vars = {}
        for k, v in frame.f_locals.items():
            if k.startswith("__"):
                continue
            try:
                local_vars[k] = repr(v)
            except Exception:
                local_vars[k] = "<unrepresentable>"

        mem = []
        for var, val in local_vars.items():
            mem.append({"address": hex(memory_counter[0]), "variable": var, "value": val})
            memory_counter[0] += 4

        stack = []
        f = frame
        while f:
            if f.f_code.co_filename == "<codevision>":
                stack.append({"function": f.f_code.co_name, "line": f.f_lineno})
            f = f.f_back
        stack.reverse()

        condition = None
        if event == "line":
            condition = _extract_condition_info(code, lineno, local_vars)

        steps.append({
            "line":       lineno,
            "event":      event,
            "variables":  copy.deepcopy(local_vars),
            "call_stack": copy.deepcopy(stack),
            "memory_map": copy.deepcopy(mem),
            "condition":  condition,
        })
        return tracer

    old_stdout, old_stderr = sys.stdout, sys.stderr
    sys.stdout = io.StringIO()
    sys.stderr = io.StringIO()
    old_trace  = sys.gettrace()

    try:
        compiled = compile(code, "<codevision>", "exec")
        sys.settrace(tracer)
        exec(compiled, {"__name__": "__main__"})
    except Exception:
        pass
    finally:
        sys.settrace(old_trace)
        sys.stdout = old_stdout
        sys.stderr = old_stderr

    return {
        "steps":      steps,
        "variables":  [s["variables"]  for s in steps],
        "call_stack": [s["call_stack"] for s in steps],
        "memory_map": [s["memory_map"] for s in steps],
    }


def _simple_trace(code: str) -> Dict[str, Any]:
    lines = [l for l in code.split("\n") if l.strip()]
    steps = [{
        "line": i + 1, "event": "line",
        "variables": {}, "call_stack": [{"function": "main", "line": i + 1}],
        "memory_map": [], "condition": None,
    } for i in range(len(lines))]
    return {
        "steps":      steps,
        "variables":  [{} for _ in steps],
        "call_stack": [[{"function": "main", "line": i + 1}] for i in range(len(steps))],
        "memory_map": [[] for _ in steps],
    }
