# How to add content

All content is in `data/*.json`. Edit those files, not the HTML. Pictures and PDFs go in the folders below.

## Before you start
- Use lowercase file names with hyphens: `git-github-2027.webp`.
- Copy an existing record and change it. Keep the commas and quotes. Use `null` for anything you don't have.
- Check your work with the local server (see `README.md`), then run `python scripts/qa-check.py`.

## New event: `data/events.json`
1. Put the poster in `img/posters/`. Also save a small copy (about 400px wide) as `<name>-thumb.webp` and set `posterThumb` to it. It shows when the mouse rests on the event in the list; without it there is simply no preview.
2. Add a record at the top of the list.

| Field | What to write |
|---|---|
| `id` | Unique, like `git-github-2027`. It becomes part of the page address |
| `title` | Event name |
| `dateText` | What people read: `14th August 2027` |
| `start`, `end` | `2027-08-14`. `end` is `null` for one day |
| `year` | Year of `start` |
| `time`, `venue`, `fee` | Text or `null` |
| `speakers` / `speakersText` | A list of names, and the same names as one sentence |
| `categories` | `Workshop`, `Talks`, `Competition`, `Events` |
| `summary` / `description` | Short line / full text |
| `poster` | `img/posters/<file>` |
| `report` / `album` | Path of the report PDF / `id` of the album, or `null` |

`dateText` and `start` must say the same date. Nothing checks this for you. `start` decides the order, and History counts a year from July to June.

## New report: `data/reports.json`
1. Put the PDF in `reports/<yyyy>/`.
2. Add `id`, `title`, `year`, `eventId`, `file` and `sizeBytes` (the size in bytes from the file's Properties).
3. Set `report` on the event to the same path as `file`.

## New album: `data/albums.json`
1. Put the photos in `img/gallery/<album-id>/`: `1.webp` and a small `1-thumb.webp`, then 2, 3 and so on.
2. Add a record with `id`, `title`, `year`, `eventId`, `cover`, `coverThumb` and `images`. Each image needs `file`, `thumb`, `alt` and `caption`. `w` and `h` (the small picture's width and height in pixels) are optional; with them the page doesn't jump while photos load.
3. Set `album` on the event to the album `id`.

## New member: `data/teams.json`
1. Put the photo in `img/team/<yyyy>/`.
2. Under the year, add to `core` (`name`, `role`, `photo`, `linkedin`, `github`) or `junior` (also `class`).

For a new year, add a block like `"2027-28": { "label": "2027-28", "core": [], "junior": [] }` at the top.

## Contact details and links
Change them in `data/site.json`.

## Removing someone's photo or details
Remove the record from `data/`, delete the picture, then commit. It stays in Git history; ask a senior if it must be removed from there too.
