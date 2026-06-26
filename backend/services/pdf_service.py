"""
CodeVision AI — PDF Report Generator
Uses ReportLab to create structured execution reports
"""

import os
import uuid
from datetime import datetime

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
        HRFlowable, PageBreak
    )
    HAS_REPORTLAB = True
except ImportError:
    HAS_REPORTLAB = False


def generate_pdf_report(
    code: str,
    language: str,
    output: str,
    steps: list,
    variables: list,
    call_stack: list,
    complexity: dict,
    explanation: str,
    flowchart: str,
    output_dir: str,
) -> str:
    filename = f"report_{uuid.uuid4().hex[:8]}.pdf"
    filepath = os.path.join(output_dir, filename)

    if not HAS_REPORTLAB:
        # Fallback: plain text "PDF"
        with open(filepath, "w") as f:
            f.write(f"CodeVision AI Report\n{'='*40}\n")
            f.write(f"Generated: {datetime.now()}\n")
            f.write(f"Language: {language}\n\n")
            f.write(f"CODE:\n{code}\n\n")
            f.write(f"OUTPUT:\n{output}\n\n")
            f.write(f"COMPLEXITY:\n{complexity}\n\n")
            f.write(f"EXPLANATION:\n{explanation}\n")
        return filepath

    doc = SimpleDocTemplate(filepath, pagesize=A4,
                            leftMargin=2*cm, rightMargin=2*cm,
                            topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    # Title
    title_style = ParagraphStyle("Title", parent=styles["Title"],
                                  fontSize=20, textColor=colors.HexColor("#6366f1"))
    story.append(Paragraph("CodeVision AI — Execution Report", title_style))
    story.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')} | Language: {language.upper()}",
                            styles["Normal"]))
    story.append(HRFlowable(width="100%", color=colors.HexColor("#6366f1")))
    story.append(Spacer(1, 0.5*cm))

    # Source Code
    story.append(Paragraph("Source Code", styles["Heading2"]))
    code_style = ParagraphStyle("Code", parent=styles["Code"],
                                 fontSize=8, backColor=colors.HexColor("#1e1e2e"))
    for line in code.split("\n")[:100]:
        story.append(Paragraph(line or " ", code_style))
    story.append(Spacer(1, 0.5*cm))

    # Output
    story.append(Paragraph("Execution Output", styles["Heading2"]))
    story.append(Paragraph(output or "(no output)", styles["Code"]))
    story.append(Spacer(1, 0.5*cm))

    # Complexity
    story.append(Paragraph("Complexity Analysis", styles["Heading2"]))
    if complexity:
        data = [
            ["Metric", "Value"],
            ["Time Complexity", complexity.get("time_complexity", "N/A")],
            ["Space Complexity", complexity.get("space_complexity", "N/A")],
        ]
        t = Table(data, colWidths=[6*cm, 10*cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#6366f1")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
        ]))
        story.append(t)
    story.append(Spacer(1, 0.5*cm))

    # AI Explanation
    if explanation:
        story.append(Paragraph("AI Explanation", styles["Heading2"]))
        story.append(Paragraph(explanation, styles["Normal"]))
        story.append(Spacer(1, 0.5*cm))

    # Variable Trace
    if variables and len(variables) > 0:
        story.append(PageBreak())
        story.append(Paragraph("Variable Trace", styles["Heading2"]))
        for i, frame in enumerate(variables[:20]):
            if isinstance(frame, dict) and frame:
                data = [["Variable", "Value"]] + [[k, str(v)[:50]] for k, v in frame.items()]
                t = Table(data, colWidths=[6*cm, 10*cm])
                t.setStyle(TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.3, colors.grey),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                ]))
                story.append(Paragraph(f"Step {i+1}", styles["Heading4"]))
                story.append(t)
                story.append(Spacer(1, 0.2*cm))

    doc.build(story)
    return filepath
