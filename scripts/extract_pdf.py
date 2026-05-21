#!/usr/bin/env python3
"""Batch OCR scanned history PDFs into data/ocr_raw/{slug}.json."""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PDF_DIR = Path(os.environ.get("PDF_DIR", "/Users/shreyash/Downloads/Ancient history "))
OUT_DIR = ROOT / "data" / "ocr_raw"


def slugify(name: str) -> str:
    base = Path(name).stem
    return re.sub(r"[^a-zA-Z0-9]+", "-", base).strip("-").lower()


def extract_pdf(pdf_path: Path) -> dict:
    try:
        from pdf2image import convert_from_path
        import pytesseract
    except ImportError as e:
        print("Install deps: pip install -r scripts/requirements.txt", file=sys.stderr)
        print("System: brew install poppler tesseract tesseract-lang", file=sys.stderr)
        raise SystemExit(1) from e

    pages_out = []
    images = convert_from_path(str(pdf_path), dpi=200)
    for i, img in enumerate(images, start=1):
        data = pytesseract.image_to_data(img, lang="eng+hin", output_type=pytesseract.Output.DICT)
        text_parts = [
            data["text"][j]
            for j in range(len(data["text"]))
            if str(data["text"][j]).strip()
        ]
        text = "\n".join(text_parts).strip()
        confs = [int(c) for c in data["conf"] if str(c).lstrip("-").isdigit() and int(c) >= 0]
        confidence = sum(confs) / len(confs) / 100.0 if confs else 0.0
        pages_out.append({
            "page": i,
            "text": text,
            "confidence": round(confidence, 3),
        })

    return {
        "pdf": pdf_path.name,
        "slug": slugify(pdf_path.name),
        "pageCount": len(pages_out),
        "pages": pages_out,
    }


def main() -> None:
    if not PDF_DIR.is_dir():
        print(f"PDF_DIR not found: {PDF_DIR}", file=sys.stderr)
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pdfs = sorted(PDF_DIR.glob("*.pdf"))
    if not pdfs:
        print(f"No PDFs in {PDF_DIR}", file=sys.stderr)
        sys.exit(1)

    print(f"Processing {len(pdfs)} PDFs from {PDF_DIR}")
    for pdf in pdfs:
        slug = slugify(pdf.name)
        out_path = OUT_DIR / f"{slug}.json"
        if out_path.exists() and os.environ.get("FORCE_OCR") != "1":
            print(f"  skip (exists): {pdf.name}")
            continue
        print(f"  OCR: {pdf.name}")
        try:
            result = extract_pdf(pdf)
            out_path.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
        except Exception as e:
            print(f"  ERROR {pdf.name}: {e}", file=sys.stderr)

    print(f"Done. Output: {OUT_DIR}")


if __name__ == "__main__":
    main()
