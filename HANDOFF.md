# HANDOFF: CSI DBIT website rebuild

Read this first. It records what is done, what is open, and the working rules.

## Project
- Rebuild of the CSI DBIT student chapter site (csi.dbit.in).
- Plain HTML, CSS and vanilla JS (ES modules). No build step. Must work on GitHub Pages (subpath) and at the domain root.
- Work only on branch `rebuild` in repo `csi_website`.
- NEVER push or merge to `master`. Pushing `master` triggers a live deploy.
- The legacy site stays live until the owner approves the rebuild.
- Visual style: printed-archive look, shared in `css/print.css`. Prototype text is never used as content.

## Working rules
- The owner works alone. Keep notes factual. Use "unknown" or "not confirmed". Do not comment on who did or did not respond.
- Owner is on Windows (PowerShell). Give PowerShell commands, or say when a command is for Git Bash. `python` works.
- Scripts first. Data scripts run as a dry run, and write only with `--apply`.
- Check data field names with a one-line Python command before writing a page that reads them.
- Relative paths only (`css/base.css`, not `/css/base.css`).
- Record every decision in DECISIONS.md. Last number: 52.
- Move fast: one page at a time, test once, fix only what breaks.

## Page pattern
Each page has `<div id="site-header">`, `<main id="main" class="web">` with `<section class="pg">`, `<div id="site-footer">`, and a module script that runs `loadSite()` then `include(site)`. Data pages load JSON with `loadJSON()` and call `showDataError()` on failure. Render with `textContent` and `createElement`, never `innerHTML` with data.
Helpers: `js/include.js` (`include`), `js/data.js` (`loadJSON`, `loadSite`, `showDataError`).

## Done
- Phases 0 to 3: skeleton, data files, shared shell, events, event detail, team, reports, gallery, album. Owner tested on Live Server and at a subpath.
- Phase 4: pages written. Owner test status for each is unknown unless noted.
  - csi-membership.html + css/membership.css: five perks listed as WhatsApp-community perks, plans, join by email. Owner confirmed the perks approach.
  - contact.html + css/contact.css: form needs the formsubmit.co hash (see open items).
  - linktree.html + css/linktree.css
  - thankyou.html, 404.html
  - mumbaiHackathon.html, gameOfCodes.html, encore.html + css/flagship.css
  - history.html + css/history.css + js/history.js (2020-21 shows an explicit "no team or events on record" note)
  - css/print.css: shared style layer, style only.
- Phase 6 QA script: scripts/qa-check.py. Last run flagged 7 of 20 pages. Findings are listed under open items.

## Open items

### Code fixes (do first)
1. `album.html` and `event.html`: two `<h1>` each. Keep one.
2. `linktree.html`: brand line should be `<h1 class="lt-brand">`.
3. `album.html`: an `<img>` without `src`. Find and fix or remove.
4. `css/gallery.css` is missing (linked by gallery.html and album.html). Check it exists and is committed.
5. `index.html`: add `<link rel="stylesheet" href="css/print.css">` after base.css; fix the missing `>` on the final `</html`.
6. `scripts/qa-check.py`: skip legacy files (`csi-leaderBoard.html`, `portfolio-details.html`, `temp.html`) and strip whitespace from link URLs.
7. Masthead on the home page: read from `data/teams.json` (2026-27). Harsh Singh is Addl. Vice-Chairperson and Treasurer. Kaustubh Gund is removed.

### Owner inputs (blockers)
8. `about.html`: vision, mission and values text is still placeholder. Owner pastes the legacy text from `git show master:index.html`. Do not invent it.
9. `contact.html`: replace `YOUR_ENDPOINT_HASH` with the formsubmit.co hash from the legacy `index.html`.
10. Membership prices (₹199 / ₹299) and the removed legacy benefits: owner to confirm.
11. Encore: confirm `https://encore.dbit.in/` loads (legacy used `http://`).
12. Mumbai Hackathon: owner decides whether the registration form link stays. Currently excluded.

### Phase 6 manual checks (not covered by the script)
13. No console errors on any page.
14. Header and footer appear on every page.
15. Keyboard reaches the nav, and the skip link works.
16. Phone width (about 375px) looks right.
17. Subpath and root both work.
18. Pages work with JavaScript off, or show a clear message.
19. Contrast meets WCAG AA on paper and yellow backgrounds.
20. Legacy files are excluded from the deploy. Do not delete them; archive outside the served folder after approval.

### Phase 7 (late data, needs owner and core team)
- 2026-27 team names and photos.
- 2025-26 event questions: AI x Blockchain details, 21 Aug 2026 orientation, report mapping for Canva and Generative AI 2025.
- Album-to-event links in `albums.json` (currently null).
- Event posters in `events.json` (currently null).
- Team placeholder photos (2018-19, 2019-20, 2021-22, and the 2026-27 juniors): keep for now.
- No report on file for Canva Bootcamp (Mar 2025) or Generative AI (Feb 2025): owner decision is to leave empty.
- Photoshop Workshop 2019: venue unknown (blank).
- LinkedIn URL in `site.json` is the `/mycompany/` link. Switch to `https://www.linkedin.com/company/computer-society-of-india-csi-dbit/`.
- Images still load from legacy `assets/` paths. Move to `img/` in the asset step.

### Phase 8 (hand-over)
- README.md, CONTENT.md (how to add an event, member, album, report), final DECISIONS.md review.
- Test: a junior can add an event without help.

## Scripts (in scripts/)
extract-legacy.py, build-events.py, build-teams.py (do NOT re-run without adding the 2026-27 changes first; see decision 34), build-albums.py, build-reports.py, copy-reports.py (dry run, then `--apply`), add-junior-2026.py (dry run, then `--apply`), qa-check.py (read-only).

## Git state
- Branch `rebuild`. Run `git status` first.
- Commit each finished page on its own. Confirm the Phase 3 files and data changes are committed.
- Test each page on Live Server and at a subpath before committing.
- Do not merge to `master` until the owner approves the full rebuild.