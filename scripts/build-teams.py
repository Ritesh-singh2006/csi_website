#!/usr/bin/env python3
"""
Phase 1 (teams). Reads the year tabs in team.html and writes:
  data/teams.json          members by year, core and junior sections
  data/teams-report.txt    counts against the audit, and anything unclear

Hidden (commented-out) blocks are skipped.
Run from the repo root:  python3 scripts/build-teams.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "team.html"
OUT = ROOT / "data" / "teams.json"
REPORT = ROOT / "data" / "teams-report.txt"

# Audit section 4.3: (core, junior) per pane id
EXPECTED = {
    "2026": (13, 0), "2025": (13, 7), "2024": (13, 6), "2023": (11, 12),
    "2022": (12, 15), "2021": (9, 0), "2020": (7, 0), "2019": (6, 0),
}
SECTION_MARK = re.compile(r"(Junior Core Team|Core Team)")


def clean(s):
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def norm_path(src):
    return re.sub(r"^(\./|/)", "", src)


def strip_comments(h):
    return re.sub(r"<!--.*?-->", "", h, flags=re.S)


def tab_labels(html):
    """Year labels from the tab buttons, e.g. pills-2025 -> '2025-26'."""
    labels = {}
    for m in re.finditer(r'id="pills-(\d{4})-tab"(.*?)</button>', html, re.S):
        text = clean(m.group(2).split(">", 1)[-1])
        if re.match(r"\d{4}-\d{2}", text):
            labels[m.group(1)] = text
    return labels


def sections(body):
    """Splits a year pane into (kind, html) parts, kind is 'core' or 'junior'."""
    parts = SECTION_MARK.split(body)
    if len(parts) == 1:
        return [("core", body)]
    out = []
    for label, content in zip(parts[1::2], parts[2::2]):
        out.append(("junior" if label.startswith("Junior") else "core", content))
    return out


def members_in(content):
    out = []
    for chunk in content.split('<div class="box">')[1:]:
        img = re.search(r'<img[^>]*src="([^"]+)"[^>]*>', chunk)
        if not img:
            continue
        alt = re.search(r'alt="([^"]*)"', img.group(0))
        h3 = re.search(r"<h3>(.*?)</h3>", chunk, re.S)
        h5 = re.search(r"<h5>(.*?)</h5>", chunk, re.S)
        icons = re.search(r'class="cust_icons">(.*?)</div>', chunk, re.S)
        links = re.findall(r'href="(https?://[^"]+)"', icons.group(1)) if icons else []
        src = norm_path(img.group(1))
        name = clean(h3.group(1)) if h3 else (alt.group(1) if alt else None)
        out.append({
            "name": name,
            "role": clean(h5.group(1)) if h5 else None,
            "photo": src,
            "placeholder": "Empty.webp" in src,
            "linkedin": next((l for l in links if "linkedin.com" in l), None),
            "github": next((l for l in links if "github.com" in l), None),
            "needsReview": [] if name and h5 else ["name or role not found"],
        })
    return out


def main():
    html = strip_comments(SRC.read_text(encoding="utf-8"))
    labels = tab_labels(html)
    panes = re.split(r'<div class="tab-pane[^"]*" id="pills-(\d{4})"', html)

    teams, lines, total = {}, [], 0
    for year, body in zip(panes[1::2], panes[2::2]):
        label = labels.get(year, year)
        core, junior = [], []
        for kind, content in sections(body):
            (junior if kind == "junior" else core).extend(members_in(content))
        teams[label] = {"label": label, "core": core, "junior": junior}
        total += len(core) + len(junior)

        exp_core, exp_junior = EXPECTED.get(year, (None, None))
        status = "OK" if (len(core), len(junior)) == (exp_core, exp_junior) else "DIFFERS"
        lines.append(f"[{status}] {label} (pane {year}): core {len(core)} "
                     f"(audit {exp_core}), junior {len(junior)} (audit {exp_junior})")
        for m in core + junior:
            if m["placeholder"]:
                lines.append(f"       photo placeholder: {m['name']}")
            for note in m["needsReview"]:
                lines.append(f"       {m['name']}: {note}")

    teams["2020-21"] = {"label": "2020-21", "note": "No team listed for this year.",
                        "core": [], "junior": []}
    lines.append("[INFO] 2020-21: no tab in legacy team.html; entry left empty")

    lines.insert(0, f"Members found: {total} (audit expects 124)")
    OUT.write_text(json.dumps(teams, indent=2, ensure_ascii=False), encoding="utf-8")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} ({total} members) and {REPORT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
