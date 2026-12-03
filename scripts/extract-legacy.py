#!/usr/bin/env python3
"""
One-time helper (Phase 1). Reads the legacy events_pages/*.html and writes:
  data/events.draft.json   draft records, NOT final
  data/extract-report.txt  every file, what was found, what was missing

Run from the repo root:  python3 scripts/extract-legacy.py
Nothing is final until a person checks each record against the report.
"""
import json
import re
import pathlib
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "events_pages"
OUT = ROOT / "data" / "events.draft.json"
REPORT = ROOT / "data" / "extract-report.txt"
EXPECTED_PAGES = 39  # audit section 4.1

LABELS = ["Date", "Time", "Venue", r"Speakers?", r"Speaker\(s\)",
          r"Registration Fee", r"Fee", r"Social Media", r"Powered by"]
LABEL_RE = "|".join(LABELS)
PLACEHOLDER_HINTS = ["lorem", "example.com", "Mr.abc", "Autem ipsum", "hellooo"]


def clean(s):
    return re.sub(r"\s+", " ", s).strip()


class LegacyText(HTMLParser):
    """Collects visible text, the first <h3> (event title) and all paragraphs."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.all_text = []
        self.h3s = []
        self.paras = []
        self._cur = None  # "h3" or "p" while inside one
        self._buf = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip += 1
        elif tag in ("h3", "p"):
            self._cur, self._buf = tag, []

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.skip -= 1
        elif tag == self._cur:
            text = clean("".join(self._buf))
            (self.h3s if tag == "h3" else self.paras).append(text)
            self._cur = None

    def handle_data(self, data):
        if self.skip:
            return
        self.all_text.append(data)
        if self._cur:
            self._buf.append(data)


def field(text, label):
    """Value after 'Label:' up to the next known label or the end of the text."""
    m = re.search(
        rf"(?:^|\s)(?:{label})\s*:?\s*(.+?)(?=\s(?:{LABEL_RE})\s*:|$)",
        text, re.I)
    return clean(m.group(1)) if m else None


def parse(path):
    p = LegacyText()
    p.feed(path.read_text(encoding="utf-8", errors="replace"))
    text = clean(" ".join(p.all_text))
    paras = [t for t in p.paras if len(t) > 40]
    description = max(paras, key=len) if paras else None
    title = p.h3s[0] if p.h3s else None
    fields = {
        "dateText": field(text, "Date"),
        "time": field(text, "Time"),
        "venue": field(text, "Venue"),
        "speakersText": field(text, r"Speaker\(s\)|Speakers?"),
        "fee": field(text, r"Registration Fee|Fee"),
    }
    flags = []
    if not title:
        flags.append("no title (first <h3>) found")
    if not fields["dateText"]:
        flags.append("no Date label found")
    if not description:
        flags.append("no description paragraph found")
    for hint in PLACEHOLDER_HINTS:
        if hint.lower() in text.lower():
            flags.append(f"placeholder text present: '{hint}'")
            break
    return {"title": title, **fields, "description": description}, flags


def main():
    files = sorted(SRC.glob("*.html"))
    records, lines = [], []
    lines.append(f"Found {len(files)} files in events_pages/ "
                 f"(audit expects {EXPECTED_PAGES})")
    if len(files) != EXPECTED_PAGES:
        lines.append("  !! count differs: check before continuing")

    for f in files:
        data, flags = parse(f)
        slug = re.sub(r"[^a-z0-9]+", "-", f.stem.lower()).strip("-")
        rec = {
            "id": slug,
            "title": data["title"],
            "dateText": data["dateText"],
            "start": None,
            "end": None,
            "time": data["time"],
            "venue": data["venue"],
            "speakers": [],
            "speakersText": data["speakersText"],
            "categories": [],
            "year": None,
            "summary": None,
            "description": data["description"],
            "poster": None,
            "report": None,
            "album": None,
            "fee": data["fee"],
            "social": None,
            "dateStatus": "legacy",
            "legacyAlternates": {},
            "legacy": f"events_pages/{f.name}",
            "needsReview": [
                "copy listing date and category from events.html card",
                "set start/end as ISO dates",
            ] + flags,
        }
        records.append(rec)
        status = "OK" if not flags else "CHECK"
        lines.append(f"[{status}] {f.name}: title={data['title']!r} "
                     f"date={data['dateText']!r}")
        for fl in flags:
            lines.append(f"       - {fl}")

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(records, indent=2, ensure_ascii=False),
                   encoding="utf-8")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {len(records)} draft records to {OUT.relative_to(ROOT)}")
    print(f"Report: {REPORT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()