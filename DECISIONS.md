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
