#!/usr/bin/env python3
"""Merge OCR raw JSON into historyData.draft.json for manual review."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OCR_DIR = ROOT / "data" / "ocr_raw"
OUT = ROOT / "data" / "historyData.draft.json"

# PDF group -> node template (from syllabus order)
NODE_MAP = [
    ("introduction-01-class-notes-1", "Introduction & Sources", -1, 2025, "general"),
    ("indus-valley-civilization-01-class-notes-2", "Indus Valley Civilization", -3300, -1300, "north"),
    ("indus-valley-civilization-02-class-notes-3", "Indus Valley (cont.)", -3300, -1300, "north"),
    ("vedic-culture-01-class-notes", "Vedic Culture (Early)", -1500, -1000, "north"),
    ("vedic-culture-02-class-notes", "Vedic Culture (Later)", -1000, -600, "north"),
    ("vedic-culture-03-class-notes", "Vedic Religion & Society", -1500, -600, "north"),
    ("vedic-culture-04-class-notes", "Vedic Polity & Economy", -1500, -600, "north"),
    ("mahajanpadas", "Mahajanapadas", -600, -300, "north"),
    ("magadh-empire", "Magadha Empire", -600, -300, "north"),
    ("mouryan-empire-01-class-notes", "Mauryan Empire", -322, -185, "north"),
    ("mouryan-empire-02-class-notes", "Mauryan Administration", -322, -185, "north"),
    ("mouryan-empire-03-class-notes", "Ashoka & Dhamma", -268, -232, "north"),
    ("post-mauryan-empire-lecture-1", "Post-Mauryan Period", -185, 300, "north"),
    ("post-mauryan-empire-lecture-2", "Post-Mauryan (cont.)", -185, 300, "north"),
    ("post-mauryan-empire-lecture-3", "Post-Mauryan (cont.)", -185, 300, "north"),
    ("relegious-revolution-1", "Religious Movements", -600, 200, "religion"),
    ("relegious-revolution-2", "Buddhism", -563, 200, "religion"),
    ("relegious-revolution-3", "Jainism", -599, 200, "religion"),
    ("relegious-revolution-4", "Religious Developments", -600, 200, "religion"),
    ("gupta-era-01", "Gupta Empire", 320, 550, "north"),
    ("post-gupta-era-02", "Post-Gupta / Harsha", 550, 750, "north"),
    ("pre-medieval-dyansty-01-after-gupta", "Pre-Medieval Dynasties", 550, 1200, "north"),
    ("pre-medieval-dyansty-02-after-gupta", "Pre-Medieval (cont.)", 550, 1200, "north"),
    ("pre-medieval-dyansty-03-after-gupta", "Pre-Medieval (cont.)", 550, 1200, "north"),
    ("sangam-era-after-pre-medieval", "Sangam Age", -300, 300, "south"),
    ("south-inidan-emp-01", "South Indian Kingdoms", 300, 1200, "south"),
    ("south-inidan-emp-02", "South Indian Kingdoms (cont.)", 300, 1200, "south"),
    ("vijaynagar-empire-and-bahamani-empire-lec-01", "Vijayanagara & Bahmani", 1336, 1646, "deccan"),
    ("vijaynagar-empire-and-bahamani-empire-lec-02", "Vijayanagara & Bahmani (cont.)", 1336, 1646, "deccan"),
    ("delhi-sultanate-1", "Delhi Sultanate", 1206, 1526, "medieval"),
    ("delhi-sultanate-2", "Delhi Sultanate (Khilji)", 1290, 1320, "medieval"),
    ("delhi-sultanate-3", "Delhi Sultanate (Tughlaq)", 1320, 1414, "medieval"),
    ("delhi-sultanate-4", "Delhi Sultanate (Sayyid/Lodi)", 1414, 1526, "medieval"),
    ("delhi-sultanate-5", "Delhi Sultanate Admin", 1206, 1526, "medieval"),
    ("delhi-sultanate-6", "Delhi Sultanate Culture", 1206, 1526, "medieval"),
    ("provincial-state-lec-1", "Provincial States", 1206, 1700, "regional"),
    ("provincial-state-lec-2", "Provincial States (cont.)", 1206, 1700, "regional"),
    ("bhakti-sufi-movement", "Bhakti & Sufi Movements", 700, 1700, "religion"),
    ("forein-invasions", "Foreign Invasions", 1000, 1526, "invasions"),
]


def slugify(name: str) -> str:
    base = Path(name).stem if "." in name else name
    return re.sub(r"[^a-zA-Z0-9]+", "-", base).strip("-").lower()


def load_ocr_text(slug: str) -> str:
    path = OCR_DIR / f"{slug}.json"
    if not path.exists():
        return ""
    data = json.loads(path.read_text(encoding="utf-8"))
    return "\n\n".join(p.get("text", "") for p in data.get("pages", []))


def bullets_from_text(text: str) -> list[str]:
    lines = []
    for line in text.splitlines():
        line = line.strip()
        if not line or len(line) < 4:
            continue
        if re.match(r"^[\-\•\*]\s*", line) or re.match(r"^\d+[\.\)]\s*", line):
            lines.append(re.sub(r"^[\-\•\*\d\.\)\s]+", "", line).strip())
        elif line[0].isupper() and len(line) < 120:
            lines.append(line)
    return lines[:40]


def main() -> None:
    lanes = [
        {"id": "general", "label": "Overview", "color": "#64748b"},
        {"id": "north", "label": "North India", "color": "#2563eb"},
        {"id": "south", "label": "South India", "color": "#059669"},
        {"id": "religion", "label": "Religion", "color": "#7c3aed"},
        {"id": "deccan", "label": "Deccan", "color": "#0891b2"},
        {"id": "medieval", "label": "Medieval North", "color": "#d97706"},
        {"id": "regional", "label": "Regional States", "color": "#db2777"},
        {"id": "invasions", "label": "Invasions", "color": "#dc2626"},
    ]

    nodes = []
    seen_ids: set[str] = set()
    for slug, title, start, end, lane in NODE_MAP:
        node_id = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:40]
        if node_id in seen_ids:
            node_id = f"{node_id}-{len(seen_ids)}"
        seen_ids.add(node_id)

        ocr = load_ocr_text(slug)
        bullets = bullets_from_text(ocr) if ocr else [f"Content from OCR pending review — {title}"]

        nodes.append({
            "id": node_id,
            "title": title,
            "startYear": start,
            "endYear": end,
            "lane": lane,
            "category": "Topic",
            "sourcePdfs": [slug],
            "parallelIds": [],
            "parentId": None,
            "summary": bullets[0] if bullets else title,
            "sections": {
                "rulers": [],
                "events": bullets[:15],
                "administration": [],
                "architecture": [],
                "religion": [],
                "literature": [],
                "artCulture": [],
            },
            "examFacts": bullets[:8],
            "keywords": [],
            "children": [],
            "sortOrder": len(nodes),
        })

    draft = {
        "meta": {
            "exam": "SSC CGL",
            "scope": "Class notes PDFs only (OCR draft)",
            "version": "draft",
        },
        "lanes": lanes,
        "nodes": nodes,
        "edges": [],
    }

    OUT.write_text(json.dumps(draft, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {OUT} ({len(nodes)} nodes)")


if __name__ == "__main__":
    main()
