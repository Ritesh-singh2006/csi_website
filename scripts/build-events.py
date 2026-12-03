#!/usr/bin/env python3
"""
Phase 1 final step. Builds data/events.json from data/events.draft.json
using the decisions in EVENTS below. Run from the repo root:
  python3 scripts/build-events.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DRAFT = ROOT / "data" / "events.draft.json"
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


def first_sentence(text):
    if not text:
        return None
    return re.split(r"(?<=[.!?])\s", text.strip(), maxsplit=1)[0][:240]


def main():
    draft = {r["legacy"].split("/", 1)[1]: r for r in json.loads(DRAFT.read_text(encoding="utf-8"))}
    problems, records, seen_ids = [], [], set()

    for file, id_, title, start, end, cats, year, alt in EVENTS:
        d = draft.get(file)
        if d is None:
            problems.append(f"missing draft record: {file}")
            continue
        if id_ in seen_ids:
            problems.append(f"duplicate id: {id_}")
        seen_ids.add(id_)
        records.append({
            "id": id_,
            "title": title,
            "dateText": d["dateText"],
            "start": start,
            "end": end,
            "time": d["time"],
            "venue": d["venue"],
            "speakers": [],
            "speakersText": d["speakersText"],
            "categories": cats,
            "year": year,
            "summary": first_sentence(d["description"]),
            "description": d["description"],
            "poster": None,
            "report": None,
            "album": None,
            "fee": d["fee"],
            "social": None,
            "dateStatus": "listing" if alt is None and start else "page",
            "legacyAlternates": {"pageDate": alt} if alt else {},
            "legacy": f"events_pages/{file}",
            "needsReview": [],
        })

    used = {e[0] for e in EVENTS} | set(EXCLUDED)
    for f in draft:
        if f not in used:
            problems.append(f"draft page not decided: {f}")

    OUT.write_text(json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(records)} events to {OUT.relative_to(ROOT)}")
    for p in problems:
        print("  !!", p)
    if not problems:
        print("  all draft pages accounted for")


if __name__ == "__main__":
    main()