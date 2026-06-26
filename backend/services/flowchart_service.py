"""
CodeVision AI — Flowchart Generator Service
Parses Python AST and generates Mermaid.js flowchart syntax
"""

import ast
import re


def generate_flowchart_from_code(code: str, language: str) -> str:
    """Generate Mermaid flowchart from source code."""
    if language == "python":
        return _python_to_mermaid(code)
    else:
        return _generic_mermaid(code, language)


def _python_to_mermaid(code: str) -> str:
    """Parse Python AST and build Mermaid flowchart."""
    try:
        tree = ast.parse(code)
        builder = MermaidBuilder()
        builder.visit(tree)
        return builder.get_chart()
    except SyntaxError as e:
        return f"flowchart TD\n    ERR[\"Syntax Error: {str(e)}\"]"


class MermaidBuilder(ast.NodeVisitor):
    def __init__(self):
        self.nodes = []
        self.edges = []
        self.counter = [0]
        self.node_stack = []

    def _new_id(self, prefix="N"):
        self.counter[0] += 1
        return f"{prefix}{self.counter[0]}"

    def _add_node(self, node_id, label, shape="rect"):
        if shape == "rect":
            self.nodes.append(f'    {node_id}["{label}"]')
        elif shape == "diamond":
            self.nodes.append(f'    {node_id}{{"{label}"}}')
        elif shape == "rounded":
            self.nodes.append(f'    {node_id}("{label}")')
        elif shape == "stadium":
            self.nodes.append(f'    {node_id}(["{label}"])')

    def _add_edge(self, from_id, to_id, label=""):
        if label:
            self.edges.append(f"    {from_id} -->|{label}| {to_id}")
        else:
            self.edges.append(f"    {from_id} --> {to_id}")

    def visit_Module(self, node):
        start_id = self._new_id("START")
        self._add_node(start_id, "START", "stadium")
        self.node_stack.append(start_id)
        self.generic_visit(node)
        end_id = self._new_id("END")
        self._add_node(end_id, "END", "stadium")
        if self.node_stack:
            self._add_edge(self.node_stack[-1], end_id)

    def visit_FunctionDef(self, node):
        fn_id = self._new_id("FN")
        self._add_node(fn_id, f"def {node.name}()", "rounded")
        if self.node_stack:
            self._add_edge(self.node_stack[-1], fn_id)
        self.node_stack.append(fn_id)
        for child in node.body:
            self.visit(child)
        self.node_stack.pop()

    def visit_If(self, node):
        cond_id = self._new_id("IF")
        try:
            cond_text = ast.unparse(node.test)[:40]
        except Exception:
            cond_text = "condition"
        self._add_node(cond_id, cond_text, "diamond")
        if self.node_stack:
            self._add_edge(self.node_stack[-1], cond_id)

        true_id = self._new_id("TRUE")
        self._add_node(true_id, "True branch", "rect")
        self._add_edge(cond_id, true_id, "Yes")
        self.node_stack.append(true_id)
        for child in node.body:
            self.visit(child)
        self.node_stack.pop()

        if node.orelse:
            false_id = self._new_id("FALSE")
            self._add_node(false_id, "False branch", "rect")
            self._add_edge(cond_id, false_id, "No")
            self.node_stack.append(false_id)
            for child in node.orelse:
                self.visit(child)
            self.node_stack.pop()
        else:
            skip_id = self._new_id("SKIP")
            self._add_node(skip_id, "Skip", "rect")
            self._add_edge(cond_id, skip_id, "No")

    def visit_For(self, node):
        loop_id = self._new_id("FOR")
        try:
            loop_text = f"for {ast.unparse(node.target)} in {ast.unparse(node.iter)}"[:40]
        except Exception:
            loop_text = "for loop"
        self._add_node(loop_id, loop_text, "diamond")
        if self.node_stack:
            self._add_edge(self.node_stack[-1], loop_id)
        body_id = self._new_id("FORBODY")
        self._add_node(body_id, "Loop body", "rect")
        self._add_edge(loop_id, body_id, "iterate")
        self._add_edge(body_id, loop_id)
        self.node_stack.append(body_id)
        for child in node.body:
            self.visit(child)
        self.node_stack.pop()

    def visit_While(self, node):
        while_id = self._new_id("WHILE")
        try:
            cond_text = ast.unparse(node.test)[:40]
        except Exception:
            cond_text = "while condition"
        self._add_node(while_id, cond_text, "diamond")
        if self.node_stack:
            self._add_edge(self.node_stack[-1], while_id)
        body_id = self._new_id("WHBODY")
        self._add_node(body_id, "Loop body", "rect")
        self._add_edge(while_id, body_id, "True")
        self._add_edge(body_id, while_id)

    def visit_Return(self, node):
        ret_id = self._new_id("RET")
        try:
            val = ast.unparse(node.value)[:30] if node.value else "None"
        except Exception:
            val = "return"
        self._add_node(ret_id, f"return {val}", "rounded")
        if self.node_stack:
            self._add_edge(self.node_stack[-1], ret_id)

    def get_chart(self):
        lines = ["flowchart TD"] + self.nodes + self.edges
        return "\n".join(lines)


def _generic_mermaid(code: str, language: str) -> str:
    """Basic line-level flowchart for unsupported languages."""
    lines = [l.strip() for l in code.split("\n") if l.strip()][:20]
    chart = ["flowchart TD", "    START([Start])"]
    prev = "START"
    for i, line in enumerate(lines):
        nid = f"L{i+1}"
        safe = line.replace('"', "'")[:40]
        chart.append(f'    {nid}["{safe}"]')
        chart.append(f"    {prev} --> {nid}")
        prev = nid
    chart.append(f"    END([End])")
    chart.append(f"    {prev} --> END")
    return "\n".join(chart)
