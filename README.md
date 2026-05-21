# SSC CGL Ancient History Revision Website

Personal visual revision engine: interactive multi-lane timeline, parallel dynasties, and exam-focused detail panels. Content scope matches the 39 class-note PDFs only.

## Quick start (website)

```bash
cd /Users/shreyash/history
python3 -m http.server 8080
```

Open [http://localhost:8080](http://localhost:8080)

## Project structure

```
index.html          Main page
css/                Styles
js/                 Vanilla ES modules
data/historyData.json   Timeline + revision content
scripts/            OCR pipeline (optional refresh)
```

## OCR pipeline (refresh content from PDFs)

### System dependencies (macOS)

```bash
brew install poppler tesseract tesseract-lang
```

### Python dependencies

```bash
cd /Users/shreyash/history
python3 -m venv .venv
source .venv/bin/activate
pip install -r scripts/requirements.txt
```

Set PDF folder (default matches your Downloads path):

```bash
export PDF_DIR="/Users/shreyash/Downloads/Ancient history "
```

### Run OCR on all PDFs

```bash
python scripts/extract_pdf.py
```

Output: `data/ocr_raw/{slug}.json` per PDF.

### Build draft JSON for review

```bash
python scripts/build_history_json.py
```

Output: `data/historyData.draft.json` — edit dates/names/bullets, then copy to `data/historyData.json`.

## Features

- Horizontal zoomable timeline with North / South / Religion / Medieval lanes
- Parallel period connectors (e.g. Mauryan || Sangam)
- Click any node for rulers, events, architecture, exam facts
- Search and era quick-jump
- Exam mode (facts + keywords only)
- Mobile: swipe timeline, bottom-sheet detail panel

## Keyboard

| Key | Action |
|-----|--------|
| ← / → | Scroll timeline |
| Esc | Close detail panel |
| / | Focus search |
