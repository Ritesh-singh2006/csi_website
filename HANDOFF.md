# HANDOFF: CSI DBIT website rebuild

Read this first in any new chat. It records what is done, what is next, and the working rules.

## Project
- Rebuild of the CSI DBIT student chapter website (csi.dbit.in).
- Plain HTML, CSS and vanilla JS (ES modules). No build step. Must work on GitHub Pages (subpath) and at the domain root.
- Work happens only on the `rebuild` branch in the repo `csi_website`.
- Do NOT push or merge to `master`. Pushing `master` triggers a live server deploy. Pushing `rebuild` does not deploy.
- The legacy site stays in place until the rebuild is approved.
- Visual master: the printed-archive prototype (styles.css, head.html, body.html, app.js, gl.js, index.html). Site pages reuse its tokens and chrome. The 3D press is home-page only and optional.

## Project files (in the Claude Project)
- WEBSITE_AUDIT.md: audit, decisions and build plan (sections 4, 7, 8, 9)
- DESIGN_BRIEF.md: design philosophy. Visual design is NOT decided (Phase 5).
- ASSET_MANIFEST.md: list of all 681 files
- Printed-archive prototype files: styles.css, head.html, body.html, app.js, gl.js, index.html
- This file (HANDOFF.md)

## Working rules
- The owner works alone on this project. Keep all notes factual. Use "unknown", "not confirmed" or "unclear". Do not write comments about who did or did not respond.
- One step at a time, in plain language, with copy-paste commands. Time is short: move fast, one page at a time, test once, fix only what breaks.
- Owner is on Windows (PowerShell). Give PowerShell-compatible commands, or say when a command is for Git Bash or Linux. `python` and `python3` both work.
- Scripts first, then a report, then the owner checks the report. Data is never copied to live files without checking. Scripts that change data run as a dry run first and write only with `--apply`.
- Before writing a page that reads a data file, check the field names with a one-line Python command (this avoided bugs in Phase 3).
- Relative paths only (css/base.css, not /css/base.css).
- Partials and data resolve from `document.baseURI` (the page URL), not from the module path.
- Record every decision in DECISIONS.md in the repo (numbered). Last number: 40.

## Page pattern (used by every Phase 3 page; reuse it)
Each page has: `<div id="site-header">`, `<main id="main" class="web">` with `<section class="pg">`, `<div id="site-footer">`, and a module script. The script does:
`const site = await loadSite(); await include(site);` then loads its own JSON with `loadJSON('x.json')` and `showDataError` on failure. Rendering uses `textContent` and `createElement`, never innerHTML with data. Layout classes from css/layout.css: `.web`, `.pg`, `.slug`, `.h2`, `.hint`, `.stack`. Each page has its own small css file with a class prefix.
Helpers: js/include.js exports `include(site)`; js/data.js exports `loadJSON`, `loadSite`, `showDataError`.

## Phases 0 to 3: DONE
- Phase 0 and 1: skeleton, data files (events, teams, albums, reports, testimonials, flagships, site), scripts in scripts/.
- Phase 2: shared shell (partials, include.js, data.js, nav.js, tokens/base/layout css), home shell (cover plus six recent events).
- Phase 3 (done, tested on Live Server and on the subpath):
  - events.html + css/events.css + js/events.js: search, year, category, sort, hash state
  - event.html + css/event.css + js/event-detail.js: detail, report button, previous and next
  - team.html + css/team.css + js/team.js: year tabs, placeholder photos, 2020-21 note
  - reports.html + css/reports.css + js/reports.js: grouped by year, "Other reports"
  - gallery.html, album.html + css/gallery.css + js/gallery.js, js/album.js: albums, native dialog lightbox
- Data state:
  - data/events.json: 37 events, cleaned by scripts/build-events.py (needs data/events.draft.json). Overrides inside the script: VENUE_OVERRIDE, TIME_OVERRIDE.
  - data/reports.json: 24 reports, linked by eventId (22 linked, 2 "other"). PDFs copied to reports/<year>/ by scripts/copy-reports.py. Originals in assets/report/ still exist.
  - data/teams.json: 2026-27 core is 12 (Kaustubh Gund removed, Harsh Singh is "Addl. Vice-Chairperson and Treasurer"), junior core is 9, photos null. Edited by scripts/add-junior-2026.py. DO NOT re-run scripts/build-teams.py unless the 2026-27 changes are added to it first (decision 34).
  - data/albums.json: 19 albums, images still use legacy paths assets/img/gallery/...
  - Stale working files are in archive/data-working/.

## Phase 4: IN PROGRESS
Static pages and the remaining home sections.
1. about.html + css/about.css + js/about.js: WRITTEN, not yet tested by the owner. The vision and mission text are bracketed placeholders. Needs the legacy text from index.html (the owner will paste it).
2. history.html: one block per academic year 2018-19 to 2026-27 (events, team link, reports), an honest empty block for 2020-21, one-line note that records before 2024 were carried over from the previous website and could not be independently verified (WEBSITE_AUDIT.md section 8.3).
3. Flagship pages: mumbaiHackathon.html, gameOfCodes.html, encore.html. Hand-written static HTML using shared components; facts are in WEBSITE_AUDIT.md section 8.3. Mumbai Hackathon is titled simply "Mumbai Hackathon" with no status label. Data in data/flagships.json.
4. csi-membership.html: benefits (verbatim from legacy), plans Rs 199 (1 year) and Rs 299 (2 years), "contact the team" call to action, no payment or form.
5. contact.html: address, email csidbit@gmail.com, https map link, form to formsubmit.co (existing endpoint), `_next` set from location at submit time.
6. linktree.html (keep URL), thankyou.html (keep URL), 404.html.
7. Remaining home sections from the prototype (values, flagships, archive, letters, masthead, membership, counters). The prototype masthead still lists Kaustubh Gund and the old Harsh Singh role: update it from teams.json when wiring the home page.
8. Optional press module (js/press.js).

## Later phases
- Phase 5: design pass, after the owner sends the theme (DESIGN_BRIEF.md section 13)
- Phase 6: QA (links, accessibility, Lighthouse, subpath and root test, JS-off check)
- Phase 7 and 8: late data, hand-over docs

## Open items (none block Phase 4)
- Team placeholder photos: 2018-19, 2019-20, 2021-22, and the 9 new 2026-27 juniors. Owner decision: keep for now.
- No report on file for Canva Bootcamp (Mar 2025) and Generative AI (Feb 2025). Owner decision: leave empty.
- Photoshop Workshop 2019: venue not on any legacy page (blank).
- Images and gallery photos still load from legacy assets/ paths. Move to img/ in the asset step.
- Legacy cleanup (assets/report/ duplicates, assets/vendor, old workshops): archive outside the served folder after the rebuild is approved. Do not delete.
- Album-to-event links (eventId) in albums.json are null. Album "Generative AI Automation Tools" (2025): event link unclear.
- Event posters are null in events.json (poster slot on event.html is empty).
- Join Now / membership details: confirm plans are current (WEBSITE_AUDIT.md question C3, late-stage).
- 2025-26 late questions (AI x Blockchain details, 21 Aug 2026 orientation): ask after the build.
- LinkedIn URL in site.json is the /mycompany/ link; switch to https://www.linkedin.com/company/computer-society-of-india-csi-dbit/ when editing the file.

## Scripts (one-time helpers in scripts/)
extract-legacy.py, build-events.py, build-teams.py (see warning above), build-albums.py, build-reports.py, copy-reports.py (dry run, then --apply), add-junior-2026.py (dry run, then --apply).

## Git state
- Branch: `rebuild`. Check `git status` before starting work.
- Phase 3 files and data changes are not yet confirmed as committed: check `git status` and commit them first.