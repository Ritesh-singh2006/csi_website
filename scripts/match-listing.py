#!/usr/bin/env python3
"""
Phase 1 helper. Reads the live event cards in events.html (commented-out
cards are skipped) and matches each one to a draft record by page file.
Writes:
  data/listing.json        one entry per live card
  data/listing-match.txt   what matched, what did not

Run from the repo root:  python3 scripts/match-listing.py
"""
import json
import re
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
LISTING = ROOT / "events.html"
DRAFT = ROOT / "data" / "events.draft.json"
OUT = ROOT / "data" / "listing.json"
MATCH = ROOT / "data" / "listing-match.txt"


def attr(block, name):
    m = re.search(rf"{name}='([^']*)'|{name}=\"([^\"]*)\"", block)
    if not m:
        return None
    return m.group(1) if m.group(1) is not None else m.group(2)


def main():
    html = LISTING.read_text(encoding="utf-8")
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)  # drop commented-out cards
    blocks = html.split('class="event-grid-container"')[1:]

    cards = []
    for raw in blocks:
        b = re.sub(r"\s+", " ", raw)
        href = re.search(r'href="\./events_pages/([^"]+)"', b)
        date = re.search(
            r'events-grid-content-date">\s*(\w+)\s*<h5[^>]*>\s*(\d+)\s*</h5>'
            r'\s*<h6[^>]*>\s*(\d{4})', b)
        title = re.search(r'events-grid-content-details-title">([^<]+)<', b)
        groups = attr(b, "data-groups")
        cards.append({
            "listingTitle": title.group(1).strip() if title else None,
            "dataTitle": attr(b, "data-title"),
            "year": attr(b, "data-date-created"),
            "groups": json.loads(groups) if groups else [],
            "page": href.group(1) if href else None,
            "visibleDate": (f"{date.group(1)} {date.group(2)} {date.group(3)}"
                            if date else None),
        })

    draft = json.loads(DRAFT.read_text(encoding="utf-8")) if DRAFT.exists() else []
    by_file = {r["legacy"].split("/", 1)[1]: r["id"] for r in draft}

    lines = [f"{len(cards)} live cards found (commented-out cards skipped)", ""]
    matched = set()
    for c in cards:
        if c["page"] is None:
            status = "NO LINK"
        elif c["page"] in by_file:
            status = "MATCH"
            matched.add(c["page"])
        else:
            status = "NO PAGE FILE"
        lines.append(f"[{status}] {c['year']} | {c['dataTitle']!r} -> "
                     f"{c['page']} | visible: {c['visibleDate']}")

    unlisted = [f for f in by_file if f not in matched]
    lines += ["", f"{len(unlisted)} draft pages not linked from any live card:"]
    lines += [f"  - {f}" for f in unlisted]

    OUT.write_text(json.dumps(cards, indent=2, ensure_ascii=False), encoding="utf-8")
    MATCH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} and {MATCH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()