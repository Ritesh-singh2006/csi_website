#!/usr/bin/env python3
"""Phase 6 quick checks for root *.html pages. Read-only.
Checks: one h1, a title, img alt and size, no root-relative links, local files exist."""
import sys
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parent.parent
SKIP = ("http://", "https://", "mailto:", "tel:", "#", "data:", "javascript:")

class Scan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.has_title = False
        self.refs = []
        self.imgs = []
        self.in_title = False
    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == "h1": self.h1 += 1
        if tag == "title": self.has_title = True
        if tag == "img": self.imgs.append(d)
        for key in ("href", "src"):
            if tag in ("a", "link", "script", "img") and d.get(key):
                self.refs.append(d[key])

bad_files = 0
for f in sorted(ROOT.glob("*.html")):
    s = Scan()
    s.feed(f.read_text(encoding="utf-8"))
    issues = []
    if s.h1 != 1: issues.append(f"h1 count is {s.h1}, expected 1")
    if not s.has_title: issues.append("no <title>")
    for i in s.imgs:
        if "alt" not in i: issues.append(f"img without alt: {i.get('src')}")
        if "width" not in i or "height" not in i: issues.append(f"img without width/height: {i.get('src')}")
    for r in s.refs:
        if r.startswith(SKIP): continue
        if r.startswith("/"):
            issues.append(f"root-relative link (must be relative): {r}")
            continue
        path = r.split("#")[0].split("?")[0]
        if path and not (f.parent / path).exists():
            issues.append(f"missing local file: {r}")
    if issues:
        bad_files += 1
        print(f"\n{f.name}")
        for x in issues: print("  -", x)

print(f"\n{bad_files} page(s) with issues, out of {len(list(ROOT.glob('*.html')))} checked.")
sys.exit(1 if bad_files else 0)