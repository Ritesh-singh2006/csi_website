#!/usr/bin/env python3
"""
Copies report PDFs from their legacy location (sourceFile in data/reports.json)
to the new location (file). Originals in assets/report/ are left in place.

Dry run by default. Nothing is copied until you pass --apply.
Run from the repo root:
  python scripts/copy-reports.py           # check only
  python scripts/copy-reports.py --apply   # copy and verify
"""
import hashlib
import json
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPORTS = ROOT / "data" / "reports.json"
LEGACY = ROOT / "assets" / "report"


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    apply = "--apply" in sys.argv
    reports = json.loads(REPORTS.read_text(encoding="utf-8"))

    problems, planned, seen_src = [], [], {}
    for r in reports:
        src = ROOT / r["sourceFile"]
        dst = ROOT / r["file"]
        if not src.exists():
            problems.append(f"source missing: {r['sourceFile']} (for {r['file']})")
            continue
        seen_src.setdefault(src.resolve(), []).append(r["file"])
        planned.append((src, dst))

    # One legacy file used by several reports is copied once per destination.
    shared = {str(s.name): d for s, d in seen_src.items() if len(d) > 1}

    print(f"{len(planned)} of {len(reports)} reports have a source file")
    for src, dests in seen_src.items():
        if len(dests) > 1:
            print(f"  shared source {src.name} -> {', '.join(dests)}")

    referenced = {s.resolve() for s, _ in planned}
    orphans = [p.name for p in LEGACY.glob("*.pdf") if p.resolve() not in referenced]
    for name in orphans:
        print(f"  not used by any report: assets/report/{name}")

    if not apply:
        print("\nDry run. Nothing copied. Re-run with --apply to copy.")
        for p in problems:
            print("  !!", p)
        return

    copied, failed = 0, []
    for src, dst in planned:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        if sha256(src) == sha256(dst):
            copied += 1
        else:
            failed.append(str(dst.relative_to(ROOT)))

    print(f"\nCopied and verified {copied} files.")
    for f in failed:
        print("  !! checksum mismatch:", f)
    for p in problems:
        print("  !!", p)


if __name__ == "__main__":
    main()