#!/bin/bash
# Batch OCR all class-note PDFs
set -e
cd "$(dirname "$0")/.."
export PDF_DIR="${PDF_DIR:-/Users/shreyash/Downloads/Ancient history }"
source .venv/bin/activate 2>/dev/null || true
python scripts/extract_pdf.py
python scripts/build_history_json.py
echo "Review data/historyData.draft.json then merge into data/historyData.json"
