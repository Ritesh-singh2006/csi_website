#!/usr/bin/env python3
"""
Phase 1 (reports). Builds data/reports.json from the PDFs in assets/report/
and the event mapping decided in DECISIONS.md. Run from the repo root:
  python3 scripts/build-reports.py
Files are NOT moved here. The move to reports/<year>/ is a later step.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "report"
OUT = ROOT / "data" / "reports.json"

# file name -> (year, event id or None, new clean name, note)
REPORTS = {
    "AgenticAI_Workshop_Report_CSI_2026.pdf": (2026, "agentic-ai-2026", "agentic-ai-workshop-2026.pdf", None),
    "Bootstrap Tailwind 2025- CSI - Report.pdf": (2025, "bootstrap-tailwind-2025", "bootstrap-tailwind-2025.pdf", None),
    "Brainwave_Roulette_Report_CSI_2025.pdf": (2025, "brainwave-roulette-2025", "brainwave-roulette-2025.pdf", None),
    "CSI_FE_Orientation_2023_report.pdf": (2023, "paging-for-csi-2023", "paging-for-csi-2023.pdf", None),
    "Canva_Event_Workshop_Report_CSI_2025.pdf": (2025, "canva-2025", "canva-2025.pdf", None),
    "Community_Learning_Bootcamp_Report.pdf": (None, None, "community-learning-bootcamp.pdf", "no event known; listed under Other reports"),
    "Gen_AI_2025.pdf": (2025, "generative-ai-automation-tools-2025", "generative-ai-automation-tools-2025.pdf", None),
    "GenerativeAIReport.pdf": (2024, "generative-ai-2024", "generative-ai-2024.pdf", "shared by 3 pages in legacy; attached to 2024 by decision"),
    "Git & GitHub Workshop Report 2024.pdf": (2024, "git-github-2024", "git-github-2024.pdf", None),
    "Git_&_Github_Workshop_report_2023.pdf": (2023, "git-github-2023", "git-github-2023.pdf", None),
    "Git_GitHub_Workshop_Report_CSI_2025.pdf": (2025, "git-github-2025", "git-github-2025.pdf", None),
    "JDBC_Report_CSI_2025.pdf": (2025, "sql-jdbc-2025", "sql-jdbc-2025.pdf", None),
    "Nextcloud Seminar Report 2024.pdf": (2024, "nextcloud-2024", "nextcloud-2024.pdf", None),
    "Node_AI_Workshop_Report.pdf": (2023, "dall-e-2-workshop-2023", "dall-e-2-workshop-2023.pdf", None),
    "Prompt Engineering Workshop Report 2025.pdf": (2025, "prompt-engineering-2025", "prompt-engineering-2025.pdf", None),
    "Spark_AR_Report.pdf": (2023, "spark-ar-2023", "spark-ar-2023.pdf", None),
    "Version_Control_Workshop_Report_CSI_2026.pdf": (2026, "version-control-system-2026", "version-control-system-2026.pdf", None),
    "Web Development Workshop Report.pdf": (2024, "web-development-series-2024", "web-development-series-2024.pdf", None),
    "WebDev_Reoprt_CSI_2025.pdf": (2025, "web-design-hosting-2025", "web-design-hosting-2025.pdf", None),
    "csi-flix.pdf": (2022, "csi-flix-2022", "csi-flix-2022.pdf", None),
    "engineer's-day.pdf": (2022, "engineers-day-2022", "engineers-day-2022.pdf", None),
    "github-workshop.pdf": (2022, "git-github-2022", "git-github-2022.pdf", "legacy AI x Blockchain link dropped; file title is Git & GitHub"),
    "mic-check.pdf": (2022, "mic-check-2022", "mic-check-2022.pdf", None),
    "100_days_coding_challenge.pdf": (None, None, "100-days-coding-challenge.pdf", "not linked in legacy; listed under Other reports"),
}


def main():
    on_disk = {p.name for p in SRC.glob("*.pdf")}
    records, problems = [], []
    for name, (year, event, clean, note) in REPORTS.items():
        if name not in on_disk:
            problems.append(f"missing in assets/report/: {name}")
        records.append({
            "id": clean.removesuffix(".pdf"),
            "title": name.removesuffix(".pdf"),
            "year": year,
            "eventId": event,
            "file": f"reports/{year or 'other'}/{clean}",
            "sourceFile": f"assets/report/{name}",
            "note": note,
        })
    for name in sorted(on_disk - set(REPORTS)):
        problems.append(f"on disk but not decided: {name}")
    OUT.write_text(json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(records)} reports to {OUT.relative_to(ROOT)}")
    print("Expected 24.")
    for p in problems:
        print("  !!", p)
    if not problems:
        print("  all PDFs accounted for")


if __name__ == "__main__":
    main()
