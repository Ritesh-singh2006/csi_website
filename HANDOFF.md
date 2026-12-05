# HANDOFF: CSI DBIT website rebuild

Read this first in any new chat. It records what is done, what is next, and the working rules.

## Project
- Rebuild of the CSI DBIT student chapter website (csi.dbit.in).
- Plain HTML, CSS and vanilla JS. No build step. Must work on GitHub Pages (subpath) and at the domain root.
- Work happens only on the `rebuild` branch in the repo `csi_website`.
- Do NOT push or merge to `master`. Pushing `master` triggers a live server deploy. Pushing `rebuild` does not deploy.
- The legacy site stays in place until the rebuild is approved.
- Visual master: the printed-archive prototype (styles.css, head.html, body.html, app.js, gl.js). Site pages reuse its tokens and chrome. Content is not copied in full. The 3D press is home-page only and optional.

## Project files (already in the Claude Project)
- WEBSITE_AUDIT.md: audit, decisions and build plan (sections 4, 7, 8, 9)
- DESIGN_BRIEF.md: design philosophy. Visual design is NOT decided (Phase 5).
- ASSET_MANIFEST.md: list of all 681 files
- Printed-archive prototype files: styles.css, head.html, body.html, app.js, gl.js, index.html
- This file (HANDOFF.md)

## Working rules
- The owner works alone on this project. Keep all notes factual. Use "unknown", "not confirmed" or "unclear". Do not write comments about who did or did not respond.
- One step at a time, in plain language, with copy-paste commands.
- Owner is on Windows (PowerShell). Give PowerShell-compatible commands, or say when a command is for Git Bash or Linux.
- Scripts first, then a report, then the owner checks the report. Data is never copied to live files without checking.
- Relative paths only (css/base.css, not /css/base.css).
- Partials and data resolve from `document.baseURI` (the page URL), not from the module path.
- Record every decision in DECISIONS.md in the repo (numbered).

## Phase 0 and 1: DONE (with open items)
- Skeleton: folders, README.md, CONTENT.md, DECISIONS.md, .nojekyll
- data/events.json: 37 events (scripts/build-events.py). Field names confirmed: id, title, start, dateText, summary, description, categories, year, venue, time, report, album. KNOWN BUG: `speakersText` and `description` contain legacy page navigation text and mojibake (for example "à¤®à¥à¤‚à¤¬à¤ˆ", "Â©"). Clean during Phase 3. Home page only reads start, title, summary and is not affected.
- data/teams.json: 124 members, 8 years, 2020-21 empty entry (scripts/build-teams.py). Matches audit.
- data/albums.json: 19 albums, 156 unique images from 158 entries (scripts/build-albums.py)
- data/reports.json: 24 reports (scripts/build-reports.py). PDFs not moved yet.
- data/testimonials.json: 5
- data/flagships.json: 3 (Mumbai Hackathon, Game of Codes, Encore)
- data/site.json: name, address, email, stats, facultyCoordinator, socials (5 legacy plus Discord and GitHub from linktree.html). LinkedIn URL is the /mycompany/ link, which works; switch to the public URL https://www.linkedin.com/company/computer-society-of-india-csi-dbit/ when editing this file.
- DECISIONS.md: decisions 1 to 26 recorded.

## Open items (do not block Phase 3)
- Photo placeholders: 2018-19 (6), 2019-20 (4), 2021-22 (1). Owner decision: keep as placeholders. Unmatched photos may be deleted later.
- Album-to-event links (eventId) are null. Leave null for now.
- Album "Generative AI Automation Tools" (2025): event link unclear.
- Reports with no known event: Community Learning Bootcamp, 100 Days Coding Challenge. Owner decision: list under "Other reports".
- Subpath test (localhost:8000/csi_website/) not run yet.
- Stale files in data/ to review: albums-report.txt, events.draft.json, extract-report.txt, listing-match.txt, listing.json, teams-report.txt. Decide keep or delete before Phase 7.

## Phase 2: DONE
Shared shell, verified on Live Server at the domain root:
- partials/header.html and partials/footer.html (Mumbai Hackathon label in tabs and Contents)
- js/include.js, js/data.js, js/nav.js (comments updated; fallback nav visible)
- css/tokens.css, css/base.css, css/layout.css (prototype palette and chrome)
- css/home.css and index.html: cover plus six most recent events, shell only (no paper sheet, no 3D press yet)
- test-shell.html removed

## Phase 3: NEXT (not started)
Data-driven pages, built as separate pages reusing the shell:
1. events.html: listing with search, year and category filters, sort. Reads events.json.
2. event.html?id=<slug>: event detail. Clean speakersText and description first (see Phase 1 known bug).
3. team.html: year tabs from teams.json, 2020-21 "No team recorded" note.
4. gallery.html and album.html?id=<slug>: albums from albums.json, native dialog lightbox.
5. reports.html: reports grouped by year, "Other reports" section.

## Later phases
- Phase 4: static pages (about, history, flagships, membership, contact, linktree, thankyou, 404). Also the remaining home sections from the prototype (values, flagships, archive, letters, masthead, membership, counters) and the optional press module (js/press.js).
- Phase 5: design pass, after the owner sends the theme (DESIGN_BRIEF.md section 13)
- Phase 6: QA (links, accessibility, Lighthouse, subpath and root test)
- Phase 7 and 8: late data, hand-over docs

## Scripts (one-time helpers in scripts/)
extract-legacy.py, build-events.py, build-teams.py, build-albums.py, build-reports.py. Their outputs are committed in data/.

## Git state
- Branch: `rebuild`. Check `git status` before starting work.
- Last closed commit: Phase 1 and 2 close-out (comments, fallback nav, decision 26).