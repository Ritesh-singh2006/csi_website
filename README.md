# CSI DBIT website (rebuild)

Static site for the Computer Society of India student chapter, Don Bosco Institute of Technology.
Plain HTML, CSS and vanilla JavaScript. No build step.

## Run it locally
Browsers block `fetch()` of JSON on `file://`, so serve the folder:

    python3 -m http.server 8000

Then open http://localhost:8000

## Folder map
- `*.html` at the root: pages (one file per page)
- `partials/`: shared header and footer
- `css/`, `js/`: styles and scripts
- `data/`: all content as JSON. Edit content here, not in HTML.
- `img/`, `reports/`, `media/`: assets
- `events_pages/`: old event URLs (redirect stubs, decided later)
- `scripts/`: one-time helpers. Not used by the site.

## Rules
- Relative paths only (`css/base.css`, not `/css/base.css`). The site must work at a subpath and at the domain root.
- Lowercase file names, hyphens, no spaces, apostrophes or brackets.
- Content goes in `data/*.json`. Never put user-facing text in JS.
