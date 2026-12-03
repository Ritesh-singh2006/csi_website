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

## Phase 1 decisions (made by Claude when the team did not answer; owner may override)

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
