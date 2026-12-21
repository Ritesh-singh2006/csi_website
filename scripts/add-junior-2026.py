#!/usr/bin/env python3
"""
Updates the 2026-27 team in data/teams.json:
- removes Kaustubh Gund from core (resigned)
- sets Harsh Singh's role to both titles
- sets the 2026-27 junior core list
Dry run by default. Pass --apply to write.
Run from the repo root:
  python scripts/add-junior-2026.py          # check only
  python scripts/add-junior-2026.py --apply  # write
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TEAMS = ROOT / "data" / "teams.json"

REMOVE_CORE = {"Kaustubh Gund"}
ROLE_FIX = {"Harsh Singh": "Addl. Vice-Chairperson and Treasurer"}

JUNIOR_2026 = [
    {"name": "Arush Kshatriya", "role": "Asst. Technical Head", "class": "SE IT"},
    {"name": "Sanskar Hande", "role": "Asst. Web Development Head", "class": "SE IT"},
    {"name": "Sreeyans Kurup", "role": "Asst. Editorial Head", "class": "SE IT"},
    {"name": "Saad Ansari", "role": "Asst. Event Head", "class": "SE COMPS"},
    {"name": "Aaron Anthony", "role": "Asst. PR Head", "class": "SE COMPS"},
    {"name": "Vedika Kandalkar", "role": "Asst. Creative Head", "class": "SE IT"},
    {"name": "Vedant Goyal", "role": "Asst. Media Head", "class": "SE COMPS"},
    {"name": "Kevin Naiju", "role": "Sponsor Head", "class": "SE IT"},
    {"name": "Varghese Shaji", "role": "Sponsor Head", "class": "SE COMPS"},
]


def main():
    apply = "--apply" in sys.argv
    data = json.loads(TEAMS.read_text(encoding="utf-8"))
    if "2026-27" not in data:
        sys.exit("2026-27 entry not found in teams.json")
    year = data["2026-27"]

    names = [m["name"] for m in JUNIOR_2026]
    if len(names) != len(set(names)):
        sys.exit("duplicate name in JUNIOR_2026")

    core_before = year.get("core", [])
    core_after = []
    for m in core_before:
        if m["name"] in REMOVE_CORE:
            print(f"  core removed: {m['name']}")
            continue
        if m["name"] in ROLE_FIX:
            print(f"  core role: {m['name']}: {m.get('role')} -> {ROLE_FIX[m['name']]}")
            m["role"] = ROLE_FIX[m["name"]]
        core_after.append(m)

    junior_after = [
        {"name": m["name"], "role": m["role"], "class": m["class"],
         "photo": None, "linkedin": None, "github": None}
        for m in JUNIOR_2026
    ]
    print(f"core: {len(core_before)} -> {len(core_after)}")
    print(f"junior: {len(year.get('junior', []))} -> {len(junior_after)}")
    for m in junior_after:
        print(f"  {m['role']}: {m['name']} ({m['class']})")

    if not apply:
        print("\nDry run. Nothing written. Re-run with --apply to write.")
        return

    year["core"] = core_after
    year["junior"] = junior_after
    TEAMS.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    print("\nWrote data/teams.json")


if __name__ == "__main__":
    main()