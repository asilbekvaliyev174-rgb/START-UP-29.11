"""Adapter Pattern: Document Parsing (pdfplumber) & Executive Reports (Excel, PDF, PowerPoint).

Commercial-Safe Licenses:
  - pdfplumber (MIT)
  - openpyxl (MIT)
  - reportlab (BSD-3-Clause)
  - python-pptx (MIT)
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import openpyxl
import pdfplumber
from pptx import Presentation
from pptx.util import Inches, Pt
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas


class DocumentReportsAdapter:
    """Unified adapter for 1C/Ministry Excel, PDF, and PowerPoint report generation + PDF parsing."""

    @staticmethod
    def extract_pdf_text(pdf_path: str | Path) -> dict[str, Any]:
        p = Path(pdf_path)
        pages_text: list[str] = []
        with pdfplumber.open(p) as pdf:
            for page in pdf.pages:
                pages_text.append((page.extract_text() or "").strip())
        return {
            "file": str(p),
            "pages": len(pages_text),
            "text_preview": "\n".join(pages_text)[:1500],
        }

    @staticmethod
    def export_excel_report(
        output_path: str | Path,
        *,
        title: str,
        rows: list[dict[str, Any]],
    ) -> str:
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "AGRO-OS Report"
        ws.append([title])
        if rows:
            headers = list(rows[0].keys())
            ws.append(headers)
            for r in rows:
                ws.append([r.get(h, "") for h in headers])
        wb.save(out)
        return str(out)

    @staticmethod
    def export_pdf_briefing(
        output_path: str | Path,
        *,
        title: str,
        subtitle: str,
        bullets: list[str],
    ) -> str:
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        c = canvas.Canvas(str(out), pagesize=A4)
        _, height = A4
        c.setFont("Helvetica-Bold", 16)
        c.drawString(50, height - 60, title)
        c.setFont("Helvetica", 11)
        c.drawString(50, height - 85, subtitle)

        y = height - 125
        c.setFont("Helvetica", 10)
        for b in bullets:
            c.drawString(60, y, f"- {b[:95]}")
            y -= 20
        c.save()
        return str(out)

    @staticmethod
    def export_pptx_deck(
        output_path: str | Path,
        *,
        title: str,
        subtitle: str,
        bullets: list[str],
    ) -> str:
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        prs = Presentation()

        # Slide 1: Cover
        slide1 = prs.slides.add_slide(prs.slide_layouts[0])
        slide1.shapes.title.text = title
        slide1.placeholders[1].text = subtitle

        # Slide 2: Executive KPIs
        slide2 = prs.slides.add_slide(prs.slide_layouts[1])
        slide2.shapes.title.text = "Strategik Ko'rsatkichlar (TERRA-MIND AI)"
        tf = slide2.placeholders[1].text_frame
        for idx, b in enumerate(bullets):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.text = b
            p.font.size = Pt(16)

        prs.save(out)
        return str(out)
