#!/usr/bin/env python3
"""
Phase 1 (gallery). Reads the image paths in gallery.html and writes:
  data/albums.json         albums with their images
  data/albums-report.txt   counts against the audit, and anything unclear

Images inside a year folder with a sub-folder are grouped by that folder.
Images stored directly in a year folder or in gallery/ are grouped by the
file-name prefix. Repeated paths are removed. Hidden blocks are skipped.
Run from the repo root:  python3 scripts/build-albums.py
"""
import json
import pathlib
import re
from collections import OrderedDict

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "gallery.html"
OUT = ROOT / "data" / "albums.json"
REPORT = ROOT / "data" / "albums-report.txt"
GALLERY = "assets/img/gallery/"
EXPECTED_IMAGES = 158  # audit section 4.4

# (year, folder on disk) -> album title
FOLDER_TITLES = {
    ("2026", "AgenticAI"): "Agentic AI Workshop",
    ("2025", "Bootstrap and Tailwind"): "Bootstrap and Tailwind Workshop",
    ("2025", "Brainwave Roulette"): "Brainwave Roulette",
    ("2025", "Canva"): "Canva",
    ("2025", "GenAI"): "Generative AI Automation Tools",
    ("2025", "GitAndGitHub"): "Git & GitHub Workshop",
    ("2025", "Prompt Engineering"): "Prompt Engineering",
    ("2025", "SQLxJDBC"): "SQLxJDBC Workshop",
    ("2025", "WebDesignAndHosting"): "Web Design & Hosting Workshop",
    ("2024", "GenAI"): "Generative AI Workshop",
    ("2024", "GitandGithub"): "Git & GitHub Workshop",
    ("2024", "NextCloud"): "NextCloud",
    ("2024", "WebDev"): "Web Development Series",
}
# Folders whose event is not certain from the audit. Title kept, flagged.
UNSURE = {("2025", "GenAI")}

# file-name prefix (lowercase) -> album title, for loose files
PREFIX_TITLES = {
    "node": "DALL-E 2 Workshop",
    "paging": "Paging for CSI",
    "sparkar": "Spark AR Workshop",
    "mic-check": "Mic Check",
    "mum-hack": "Mumbai Hackathon",
    "hackathon": "Mumbai Hackathon",
    "hackthon": "Mumbai Hackathon",
    "mumbaihackathon": "Mumbai Hackathon",
    "mu": "Mumbai Hackathon",
    "engday": "Engineer's Day",
    "engineeday": "Engineer's Day",
    "enginnersday": "Engineer's Day",
}


def strip_comments(h):
    return re.sub(r"<!--.*?-->", "", h, flags=re.S)


def norm_path(src):
    return re.sub(r"^(\./|/)", "", src)


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def human(folder):
    return re.sub(r"(?<=[a-z])(?=[A-Z])", " ", folder)


def classify(src):
    """Returns (year, title, how, needs_review) for one gallery path."""
    parts = src[len(GALLERY):].split("/")
    if len(parts) >= 3:                      # year/folder/file
        year, folder = parts[0], parts[1]
        title = FOLDER_TITLES.get((year, folder))
        if title:
            review = [] if (year, folder) not in UNSURE else ["event not certain; confirm"]
            return year, title, "folder", review
        return year, human(folder), "folder", ["title guessed from folder name"]
    name = parts[-1]
    stem = re.sub(r"\.\w+$", "", name)
    ym = re.search(r"(20\d{2})", name)
    year = parts[0] if len(parts) == 2 else (ym.group(1) if ym else "unknown")
    m = re.match(r"[A-Za-z\-]+", stem)
    key = m.group(0).strip("-").lower() if m else ""
    title = PREFIX_TITLES.get(key)
    if title:
        return year, title, "file name", ["grouped by file name; confirm event"]
    return year, f"Unmapped ({key or stem})", "file name", ["no title for this prefix"]


def main():
    html = strip_comments(SRC.read_text(encoding="utf-8"))
    raw = []
    for m in re.finditer(r'<img[^>]*?src="([^"]+)"', html):
        src = norm_path(m.group(1))
        if src.startswith(GALLERY):
            raw.append(src)

    seen, unique, duplicates = set(), [], []
    for src in raw:
        if src in seen:
            duplicates.append(src)
            continue
        seen.add(src)
        unique.append(src)

    groups = OrderedDict()
    for src in unique:
        year, title, how, review = classify(src)
        groups.setdefault((year, title), {"how": how, "files": [], "review": set()})
        g = groups[(year, title)]
        g["files"].append(src)
        g["review"].update(review)

    albums, lines = [], []
    for (year, title), g in groups.items():
        images = [{"file": f, "alt": f"{title}, photo {i}", "caption": None}
                  for i, f in enumerate(g["files"], 1)]
        review = sorted(g["review"]) + ["link to an event"]
        albums.append({
            "id": slug(f"{year}-{title}"),
            "title": title,
            "year": int(year) if year.isdigit() else year,
            "eventId": None,
            "cover": images[0]["file"],
            "images": images,
            "needsReview": review,
        })
        lines.append(f"{year} | {title} ({g['how']}): {len(images)} images")

    header = (f"Images found: {len(raw)} (audit expects {EXPECTED_IMAGES}); "
              f"repeated paths removed: {len(duplicates)}; "
              f"unique images: {len(unique)}; albums: {len(albums)}")
    lines.insert(0, header)
    for d in duplicates:
        lines.append(f"repeated path removed: {d}")

    OUT.write_text(json.dumps(albums, indent=2, ensure_ascii=False), encoding="utf-8")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} ({len(unique)} images, {len(albums)} albums) "
          f"and {REPORT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
