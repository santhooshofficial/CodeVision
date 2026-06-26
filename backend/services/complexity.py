"""
CodeVision AI — Complexity Analyzer
Static analysis based heuristics for Big-O estimation
"""

import ast
import re


def analyze_complexity(code: str, language: str) -> dict:
    """Estimate time and space complexity via AST analysis (Python) or heuristics."""
    if language == "python":
        return _analyze_python(code)
    else:
        return _heuristic_analysis(code)


def _analyze_python(code: str) -> dict:
    try:
        tree = ast.parse(code)
        analyzer = ComplexityAnalyzer()
        analyzer.visit(tree)
        return analyzer.result()
    except Exception:
        return _default()


class ComplexityAnalyzer(ast.NodeVisitor):
    def __init__(self):
        self.loop_depth = 0
        self.max_loop_depth = 0
        self.has_recursion = False
        self.function_names = set()
        self.calls = []
        self.has_list_alloc = False
        self.nested_containers = 0

    def visit_FunctionDef(self, node):
        self.function_names.add(node.name)
        self.generic_visit(node)

    def visit_Call(self, node):
        if isinstance(node.func, ast.Name):
            self.calls.append(node.func.id)
        self.generic_visit(node)

    def visit_For(self, node):
        self.loop_depth += 1
        self.max_loop_depth = max(self.max_loop_depth, self.loop_depth)
        self.generic_visit(node)
        self.loop_depth -= 1

    def visit_While(self, node):
        self.loop_depth += 1
        self.max_loop_depth = max(self.max_loop_depth, self.loop_depth)
        self.generic_visit(node)
        self.loop_depth -= 1

    def visit_List(self, node):
        self.has_list_alloc = True
        self.generic_visit(node)

    def result(self) -> dict:
        # Check recursion
        for call in self.calls:
            if call in self.function_names:
                self.has_recursion = True

        # Time complexity
        if self.has_recursion:
            time_c = "O(2ⁿ)"
            time_exp = "Recursive calls suggest exponential time unless memoized."
        elif self.max_loop_depth == 0:
            time_c = "O(1)"
            time_exp = "No loops — constant time."
        elif self.max_loop_depth == 1:
            time_c = "O(n)"
            time_exp = "Single loop — linear time."
        elif self.max_loop_depth == 2:
            time_c = "O(n²)"
            time_exp = "Nested loops — quadratic time."
        elif self.max_loop_depth == 3:
            time_c = "O(n³)"
            time_exp = "Triple nested loops — cubic time."
        else:
            time_c = f"O(n^{self.max_loop_depth})"
            time_exp = f"{self.max_loop_depth}-level nested loops."

        # Space complexity
        if self.has_list_alloc:
            space_c = "O(n)"
            space_exp = "Dynamic list allocation — linear space."
        else:
            space_c = "O(1)"
            space_exp = "No significant dynamic allocation."

        return {
            "time_complexity": time_c,
            "space_complexity": space_c,
            "time_explanation": time_exp,
            "space_explanation": space_exp,
            "loop_depth": self.max_loop_depth,
            "has_recursion": self.has_recursion,
        }


def _heuristic_analysis(code: str) -> dict:
    """Rough loop-counting heuristic for non-Python."""
    loop_keywords = ["for", "while", "foreach", "do {", "loop"]
    loop_count = sum(code.lower().count(kw) for kw in loop_keywords)

    if loop_count == 0:
        tc, te = "O(1)", "No loops detected."
    elif loop_count == 1:
        tc, te = "O(n)", "One loop detected."
    elif loop_count == 2:
        tc, te = "O(n²)", "Possible nested loops."
    else:
        tc, te = "O(n^k)", f"{loop_count} loops detected."

    return {
        "time_complexity": tc,
        "space_complexity": "O(1)",
        "time_explanation": te,
        "space_explanation": "Static analysis only for this language.",
        "loop_depth": loop_count,
        "has_recursion": False,
    }


def _default() -> dict:
    return {
        "time_complexity": "O(n)",
        "space_complexity": "O(1)",
        "time_explanation": "Could not analyze.",
        "space_explanation": "Could not analyze.",
        "loop_depth": 0,
        "has_recursion": False,
    }
