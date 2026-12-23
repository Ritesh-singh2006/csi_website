# Decisions log

Record each decision here with date and who decided. Source: WEBSITE_AUDIT.md §8 and §9.

| # | Decision | Status |
|---|---|---|
| 1 | Rebuild from scratch in plain HTML/CSS/JS, no build step | Decided |
| 2 | Repo root equals site root; relative paths only | Decided |
| 3 | Contact is email only (csidbit@gmail.com); no phone numbers | Decided |
| 4 | Leaderboard dropped | Decided |
| 5 | Mumbai Hackathon marked as discontinued | Decided |
| 6 | Old `events_pages/*.html` URLs: keep stubs or drop | OPEN (X4) |
| 7 | Analytics: none in first build | OPEN (X5) |
| 8 | Design tokens and look | OPEN (Phase 5, owner's theme) |
| 9 | Deployment via GitHub Pages / server script | OPEN (X1, do not touch deploy.yml yet) |

## Phase 1 decisions (proposed by Claude; owner may override)

| # | Decision |
|---|---|
| 10 | Events: 37 records built from events.draft.json by scripts/build-events.py |
| 11 | Excluded: gameofcodes.html (template text). goc.html goes to flagships.json |
| 12 | Bootstrap and Tailwind 2026 listing card (no page) dropped as a duplicate of the 2025 event |
| 13 | Mislinked cards corrected by page content: "Spark AR" card linking git23.html is Git 2023; "Web Development Series" 2025 card linking Gen_AI_2025.html is Generative AI |
| 14 | Dates: listing card date wins; page date kept in legacyAlternates.pageDate |
| 15 | Joomla title set to "Joomla! Workshop and Competition" (page has none) |
| 16 | Reports: mapping in scripts/build-reports.py. GenerativeAIReport.pdf attached to 2024; github-workshop.pdf attached to Git 2022; two unlinked PDFs listed under Other reports |
| 17 | Testimonials: index.html attributions kept; disputed quotes flagged in needsReview |
| 18 | Flagships: Mumbai Hackathon marked past; Game of Codes and Encore status unknown |

| 19 | Teams: 124 members from team.html, 8 years, core and junior sections. 2020-21 kept as an empty entry (no tab in legacy). Placeholder photos kept and marked. |
| 20 | Albums: 19 albums from gallery.html. Folder-based albums keep their folder; loose 2022 and 2023 images are grouped by file-name prefix and marked for review. Two repeated image paths removed (158 entries, 156 unique). |
| 21 | Album titles: folder names expanded to readable titles (e.g. AgenticAI becomes Agentic AI Workshop). Album-to-event links left empty (eventId null) until reviewed. |
22. Partials and data are resolved from document.baseURI (the page URL), not from the module path. Works on Live Server, python3 http.server and GitHub Pages subpaths.
23. Header and footer are partials in partials/header.html and partials/footer.html. Nav labels: Home, About, Events, Mumbai Hackathon, Game of Codes, Encore, Team, Gallery, Reports, Join, Contact.
24. Visual master is the printed-archive prototype (styles.css, head.html, body.html, app.js, gl.js). Site pages reuse its tokens and chrome. Content is not copied in full; the 3D press runs on the home page only and is optional.
25. Social links are taken from the legacy footer and linktree.html (Twitter, Facebook, Instagram, LinkedIn, YouTube, Discord, GitHub). LinkedIn uses the /mycompany/ URL until verified.
26. Phase 1 and Phase 2 status: data files, shell (header, footer, Contents dialog, tokens, base and layout CSS) and the home page cover with recent events are working on Live Server and python3 http.server at the domain root. Subpath check not run. Known data issues recorded for Phase 3: events.json speakersText and description contain legacy page navigation and mojibake, to be cleaned during the event page build. Photos for 2018-20 remain placeholders by owner decision. Reports without an event go under "Other reports".
## Phase 3 (data-driven pages) and Phase 4 start

27. Phase 3 pages are separate files, each with its own stylesheet and class prefix: events.html (`.ev-`), event.html (`.ev-` detail rules in css/event.css), team.html (`.tm-`), reports.html (`.rp-`), gallery.html and album.html (`.gl-`, `.al-`, `.lb`). Each reads its JSON through js/data.js and renders with textContent only. Filter state on events.html is kept in the URL hash. Shared rules between home.css and the page stylesheets are not merged until the design phase.

28. events.json is built by scripts/build-events.py from data/events.draft.json (the draft file must stay). The script repairs mojibake, cuts navigation and footer text from description, speakersText, venue and time, fills speakers, links reports, and writes every change into needsReview. The final run found no leftover labels. 35 of 37 records carry informational notes (18 with no speaker found, 15 with no report, 10 with navigation text removed).

29. Reports are linked to events by `eventId` in data/reports.json (not by file name). 22 of 24 reports have an eventId. The two without one (community-learning-bootcamp, 100-days-coding-challenge) are listed under "Other reports" on reports.html.

30. Report PDFs were copied (not moved) to reports/<year>/ and reports/other/ with scripts/copy-reports.py, which verifies checksums. The originals in assets/report/ stay in place until the legacy cleanup. This means the PDFs currently exist twice (about 41 MB extra).

31. Report mapping confirmed from the PDFs' own first pages: Gen_AI_2025.pdf is the Generative AI Automation Tools workshop of 13 August 2025; GenerativeAIReport.pdf is the Generative AI Workshop of 27 and 28 February 2024; the Canva report is the Canva workshop of 1 October 2025. Canva Bootcamp (March 2025) and Generative AI (February 2025) have no report on file. Owner decision: leave them empty.

32. Values supplied by the owner and set as overrides in build-events.py: venue for generative-ai-2024 (IT lab 5 and 6, A wing) and canva-2025 (IT lab 6, A wing); time for photoshop-workshop-battle-2019 corrected to 11:30am (am confirmed). Photoshop Workshop venue is not on any legacy page and stays blank.

33. 2026-27 team changes in data/teams.json, made with scripts/add-junior-2026.py: Kaustubh Gund removed from core (resigned); Harsh Singh's role is "Addl. Vice-Chairperson and Treasurer"; core is now 12 members. The Junior Core Team has 9 members: Arush Kshatriya, Sanskar Hande, Sreeyans Kurup, Saad Ansari, Aaron Anthony, Vedika Kandalkar, Vedant Goyal, Kevin Naiju and Varghese Shaji. Kevin Naiju and Varghese Shaji are junior core with the plain title "Sponsor Head" (no "Asst." prefix). Photos are null (placeholders). Class (SE IT / SE COMPS) is stored in a `class` field.

34. scripts/build-teams.py must not be re-run without first adding the 2026-27 changes to it, because it rebuilds teams.json from the legacy pages and would erase decision 33.

35. Photo placeholders (2018-19, 2019-20, 2021-22, and the 2026-27 juniors) stay as placeholders. Owner decision: not now.

36. Gallery and album pages load images from the legacy paths in albums.json (assets/img/gallery/...). Moving images into img/gallery/ is deferred to the asset step and the legacy cleanup.

37. Stale working files moved from data/ to archive/data-working/: albums-report.txt, extract-report.txt, listing-match.txt, listing.json, teams-report.txt. data/events.draft.json stays in data/ because build-events.py reads it.

38. Subpath test (localhost:8000/csi_website/) run for events, event and team pages: passed.

39. Legacy cleanup rule: duplicated legacy assets (assets/report/ and others) are archived outside the served folder, not deleted, and only after the rebuild is approved.

40. Phase 3 closed. Phase 4 started: about.html, css/about.css and js/about.js written (pillars, vision and mission, faculty coordinator and email from site.json). The vision and mission blocks hold bracketed placeholders until the legacy text from index.html is pasted in. Not yet tested by the owner.

.
The Mumbai Hackathon page lists prize money and facts from the audit only. Its registration form link is not included until the owner decides whether the event continues.
The Encore page links to https://encore.dbit.in/ (legacy used http://). Confirm it loads before publishing.
The flagship pages (Mumbai Hackathon, Game of Codes, Encore) are static HTML using the print layer, not data-driven.
history.html groups events by academic year (July to June) from events.json. 2020-21 shows an explicit "no team or events on record" note.
The vision, mission and values text on about.html is not yet filled; the legacy text is to be pasted by the owner. Nothing is invented.
The print visual layer lives in css/print.css. It holds style only, no content. The prototype's text is never used as content.
Phase 6 QA is run with scripts/qa-check.py (read-only) plus a manual checklist. The script's root-relative and h1 findings on legacy pages are expected, since legacy pages are not in the rebuild.
Masthead confirmed: Harsh Singh is Addl. Vice-Chairperson and Treasurer; Kaustubh Gund is removed.

Membership perks are delivered through the member WhatsApp community groups. The website lists the five perks and the bonus digital ID as headline perks only, with no mechanics, check-in or QR claims. (Source: CSI DBIT Member Perks Guide.)
The membership page is rebuilt around the perks guide. Legacy benefits not in the guide (certificate, internships, industrial visits, free registration) are removed pending owner confirmation.
Plan prices ₹199 (one year) and ₹299 (two years) are kept as legacy figures, pending owner confirmation.
Membership is joined by contacting a CSI core team member or emailing csidbit@gmail.com. No online payment or form.