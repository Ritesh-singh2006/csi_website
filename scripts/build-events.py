#!/usr/bin/env python3
"""
Builds data/events.json from data/events.draft.json.
- Repairs mojibake and removes navigation/footer text
- Cleans venue and time, which also carry legacy labels
- Fills speakers and stores clean speaker text
- Links reports from data/reports.json (by eventId)
- Records every change, and every leftover label, in needsReview
Run from the repo root:  python scripts/build-events.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DRAFT = ROOT / "data" / "events.draft.json"
REPORTS = ROOT / "data" / "reports.json"
OUT = ROOT / "data" / "events.json"

# (page file, id, title, start, end, categories, year, alternate page date or None)
EVENTS = [
    ("Version Control System.html", "version-control-system-2026", "Version Control System Workshop", "2026-08-14", None, ["Workshop"], 2026, None),
    ("AI_Blockchain_2025.html", "ai-blockchain-2025", "AI x Blockchain Workshop", "2025-03-04", None, ["Workshop"], 2025, "2020-08-04"),
    ("AgenticAI26.html", "agentic-ai-2026", "Agentic AI Workshop", "2026-03-05", "2026-03-06", ["Workshop"], 2026, None),
    ("Bootstrap and Tailwind 2025.html", "bootstrap-tailwind-2025", "Bootstrap and Tailwind Workshop", "2025-10-15", None, ["Workshop"], 2025, None),
    ("Brainwave Roulette.html", "brainwave-roulette-2025", "Brainwave Roulette", "2025-09-17", None, ["Workshop"], 2025, None),
    ("Canva_25-26.html", "canva-2025", "Canva", "2025-10-01", None, ["Workshop"], 2025, None),
    ("Canva_Bootcamp_2025.html", "canva-bootcamp-2025", "Canva Bootcamp", "2025-03-12", None, ["Workshop"], 2025, None),
    ("Gen_AI_2025.html", "generative-ai-2025", "Generative AI workshop", "2025-02-12", None, ["Talks"], 2025, None),
    ("Gen_AI_25-26.html", "generative-ai-automation-tools-2025", "Generative AI Automation Tools Workshop", "2025-08-13", None, ["Workshop"], 2025, None),
    ("Prompt_Engineering_2025.html", "prompt-engineering-2025", "Prompt Engineering", "2025-10-08", None, ["Workshop"], 2025, None),
    ("codepremier.html", "code-premier-league-2019", "Code Premier League", "2019-09-09", None, ["Competition"], 2019, None),
    ("csi-flix.html", "csi-flix-2022", "CSI-FLIX", "2022-08-30", None, ["Talks", "Events"], 2022, None),
    ("cyber&hacking.html", "cyber-security-ethical-hacking-2019", "Cyber Security and Ethical Hacking", "2019-07-10", None, ["Talks"], 2019, "2018-07-10"),
    ("cybersecurity.html", "cyber-security-2018", "Cyber Security", "2018-09-05", "2018-09-06", ["Workshop", "Talks"], 2018, None),
    ("dalle2_workshop.html", "dall-e-2-workshop-2023", "DALL-E 2 Workshop", "2023-02-23", None, ["Workshop"], 2023, None),
    ("dataanalytics.html", "data-analytics-iot-2020", "Data Analytics in IoT", "2020-07-18", None, ["Talks"], 2020, None),
    ("easycode.html", "easycode-2019", "EasyCode", "2019-09-11", None, ["Competition"], 2019, "2019-09-09"),
    ("eng-day.html", "engineers-day-2022", "Engineer's Day", "2022-09-15", None, ["Talks"], 2022, "2020-09-15"),
    ("ethicalhacking.html", "ethical-hacking-2018", "Ethical Hacking", "2018-09-10", None, ["Talks"], 2018, None),
    ("gamedev.html", "game-development-2018", "Game Development", "2018-09-14", None, ["Workshop", "Competition"], 2018, None),
    ("genAI.html", "generative-ai-2024", "Generative AI workshop", "2024-02-27", "2024-02-28", ["Workshop"], 2024, None),
    ("git.html", "git-github-2022", "Git & Github Workshop", "2022-08-04", "2022-08-05", ["Workshop"], 2022, "2020-08-04"),
    ("git23.html", "git-github-2023", "Git & Github Workshop", "2023-08-04", None, ["Workshop"], 2023, None),
    ("git24.html", "git-github-2024", "Git & Github Workshop", "2024-08-07", None, ["Workshop"], 2024, None),
    ("git25.html", "git-github-2025", "Git & Github Workshop", "2025-07-23", None, ["Workshop"], 2025, None),
    ("joomla.html", "joomla-2020", "Joomla! Workshop and Competition", "2020-08-30", "2020-08-31", ["Workshop"], 2020, None),
    ("linuxworkshop.html", "pc-assembly-linux-2019", "PC Assembly and Linux Workshop", "2019-01-19", None, ["Workshop"], 2019, None),
    ("mathforAI.html", "mathematics-for-ai-2020", "Mathematics for Artificial Intelligence", "2020-06-25", None, ["Talks"], 2020, None),
    ("mic-check.html", "mic-check-2022", "Mic Check", "2022-07-29", None, ["Events", "Talks"], 2022, "2022-07-22"),
    ("nextcloud.html", "nextcloud-2024", "NextCloud", "2024-08-29", None, ["Talks"], 2024, None),
    ("paging_for_csi.html", "paging-for-csi-2023", "Paging for CSI", "2023-01-27", None, ["Talks", "Events"], 2023, None),
    ("photoshop.html", "photoshop-workshop-battle-2019", "Photoshop Workshop and Battle", "2019-08-31", None, ["Workshop", "Competition"], 2019, None),
    ("sparkAR.html", "spark-ar-2023", "Spark AR Workshop", "2023-03-13", "2023-03-14", ["Workshop"], 2023, None),
    ("sqlxjdbc.html", "sql-jdbc-2025", "SQLxJDBC Workshop", "2025-08-06", None, ["Workshop"], 2025, None),
    ("talkbyjatin.html", "talk-jatin-malhotra-2018", "Talk by Jatin Malhotra", "2018-07-05", None, ["Talks"], 2018, "2018-09-09"),
    ("webdesignandhosting25.html", "web-design-hosting-2025", "Web Design and Hosting Workshop", "2025-07-30", None, ["Workshop"], 2025, None),
    ("webdev.html", "web-development-series-2024", "Web Development Series", "2024-09-04", None, ["Workshop"], 2024, None),
]

EXCLUDED = {
    "gameofcodes.html": "template placeholder text",
    "goc.html": "flagship (Game of Codes), goes to flagships.json",
}

# Values supplied from the owner's report details (legacy pages left these blank or wrong).
VENUE_OVERRIDE = {
    "generative-ai-2024": "IT lab 5 and 6, A wing",
    "canva-2025": "IT lab 6, A wing",
}
TIME_OVERRIDE = {
    "photoshop-workshop-battle-2019": "11:30am",
}

# Navigation and footer text that starts after the real content.
NAV_MARKERS = [
    "View Report", "Other Organizations", "Useful Links", "Flagship Events",
    "More Links", "Leader Board", "© Copyright", "Made with",
]

# Field labels that leak into venue, time and speakers text.
FIELD_RE = re.compile(r"\s(?:Description|Speakers?|Venue|Date|Time)\s")

# Mojibake: UTF-8 bytes that were read as Latin-1 or cp1252.
MOJI = re.compile(r"Ã.|Â.|à¤|à¥|â€")

# Any of these still present after cleaning means a label was missed.
LEFTOVER = re.compile(r"View Report|Other Organizations|Useful Links|Description|Made with|Copyright|à¤|à¥|Ã.")


def fix_mojibake(text):
    if not text or not MOJI.search(text):
        return text, False
    for enc in ("cp1252", "latin-1"):
        try:
            fixed = text.encode(enc).decode("utf-8")
            return fixed, fixed != text
        except (UnicodeEncodeError, UnicodeDecodeError):
            continue
    return text, False


def cut_at(text, field_labels=False):
    """Return text up to the first navigation marker (and field label, if asked)."""
    if not text:
        return text
    cut = len(text)
    for m in NAV_MARKERS:
        i = text.find(m)
        if i != -1:
            cut = min(cut, i)
    if field_labels:
        m = FIELD_RE.search(text)
        if m:
            cut = min(cut, m.start())
    return text[:cut].rstrip(" \t\r\n-|·:,")


def clean(text, notes, label, field_labels=False):
    text, moji = fix_mojibake(text)
    if moji:
        notes.append(f"{label}: mojibake repaired")
    cleaned = cut_at(text, field_labels)
    if cleaned != text:
        notes.append(f"{label}: navigation or label text removed")
    return cleaned


def first_sentence(text):
    if not text:
        return None
    return re.split(r"(?<=[.!?])\s", text.strip(), maxsplit=1)[0][:240]


# Speakers are the words between the title and the next field label in speakersText.
SPEAKER_RE = re.compile(r"^(.*?)\s+(?:Description|Venue|Date|Time)\b", re.S)


def speakers_from(speakers_text):
    """Return (list of names, clean speaker text)."""
    if not speakers_text:
        return [], ""
    m = SPEAKER_RE.match(speakers_text)
    head = (m.group(1) if m else speakers_text).strip()
    if not head or len(head) > 160:
        return [], ""
    parts = re.split(r"\s+and\s+|,\s*", head)
    return [p.strip() for p in parts if p.strip()], head


def load_reports():
    """Map event id -> report file path, from data/reports.json eventId."""
    if not REPORTS.exists():
        return {}
    out = {}
    for r in json.loads(REPORTS.read_text(encoding="utf-8")):
        if r.get("eventId") and r.get("file"):
            out.setdefault(r["eventId"], r["file"])
    return out


def main():
    draft = {r["legacy"].split("/", 1)[1]: r for r in json.loads(DRAFT.read_text(encoding="utf-8"))}
    reports = load_reports()
    problems, records, seen_ids = [], [], set()

    for file, id_, title, start, end, cats, year, alt in EVENTS:
        d = draft.get(file)
        if d is None:
            problems.append(f"missing draft record: {file}")
            continue
        if id_ in seen_ids:
            problems.append(f"duplicate id: {id_}")
        seen_ids.add(id_)

        notes = []
        description = clean(d["description"], notes, "description")
        if description.startswith("Description "):
            description = description[len("Description "):].lstrip()
            notes.append("description: leading label removed")

        venue = clean(d["venue"], notes, "venue", field_labels=True)
        if id_ in VENUE_OVERRIDE:
            venue = VENUE_OVERRIDE[id_]
            notes.append("venue: set from owner's report details")
        
        time = clean(d["time"], notes, "time", field_labels=True)
        if id_ in TIME_OVERRIDE:
            time = TIME_OVERRIDE[id_]
            notes.append("time: corrected to am (owner confirmed)")
        
        speakers_raw = clean(d["speakersText"], notes, "speakersText")
        speakers, speakers_text = speakers_from(speakers_raw)
        if not speakers:
            notes.append("speakers: none found in legacy text")

        # Anything left over means a label was missed. Flag it for review.
        for label, value in (("description", description), ("venue", venue), ("time", time)):
            if value and LEFTOVER.search(value):
                notes.append(f"{label}: possible leftover label, check")

        report = reports.get(id_)
        if report is None:
            notes.append("report: no matching entry in reports.json")

        records.append({
            "id": id_,
            "title": title,
            "dateText": d["dateText"],
            "start": start,
            "end": end,
            "time": time or None,
            "venue": venue or None,
            "speakers": speakers,
            "speakersText": speakers_text or None,
            "categories": cats,
            "year": year,
            "summary": first_sentence(description),
            "description": description,
            "poster": None,
            "report": report,
            "album": None,
            "fee": d["fee"],
            "social": None,
            "dateStatus": "listing" if alt is None and start else "page",
            "legacyAlternates": {"pageDate": alt} if alt else {},
            "legacy": f"events_pages/{file}",
            "needsReview": notes,
        })

    used = {e[0] for e in EVENTS} | set(EXCLUDED)
    for f in draft:
        if f not in used:
            problems.append(f"draft page not decided: {f}")

    OUT.write_text(json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(records)} events to {OUT.relative_to(ROOT)}")
    flagged = [r for r in records if r["needsReview"]]
    leftovers = [r["id"] for r in records if any("leftover" in n for n in r["needsReview"])]
    print(f"  {len(flagged)} records have notes in needsReview")
    print(f"  {len(leftovers)} records with possible leftover labels: {leftovers or 'none'}")
    for p in problems:
        print("  !!", p)
    if not problems:
        print("  all draft pages accounted for")


if __name__ == "__main__":
    main()