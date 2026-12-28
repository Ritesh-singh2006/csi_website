# CSI DBIT Website

The official website of the Computer Society of India (CSI) student chapter at Don Bosco Institute of Technology, Kurla, Mumbai.

**Live site:** [csi.dbit.in](https://csi.dbit.in)

## About

CSI DBIT organises workshops, talks, contests and hackathons that help students learn, build and meet people in technology. The website covers the chapter's events and reports, team, photo gallery, history and membership.

## Tech stack

Plain HTML, CSS and JavaScript, with no build step. Content is stored as JSON in `data/`.

## Run it locally

The pages load JSON with `fetch()`, which browsers block for files opened directly, so serve the folder:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. On some systems the command is `python3`.

## Project structure

| Path | Contents |
|---|---|
| `*.html` | Pages, one file each |
| `partials/` | Shared header and footer |
| `css/`, `js/` | Styles and scripts |
| `data/` | Site content as JSON |
| `img/`, `reports/` | Images, videos and event report PDFs |
| `assets/` | Older media. The Team page still uses `assets/img/team/` |
| `scripts/` | Maintenance checks, not used by the site |

## Updating content

See [CONTENT.md](CONTENT.md) for how to add events, photos, reports and team members.

- Edit content in `data/*.json` where possible.
- Use relative paths (`css/base.css`, not `/css/base.css`).
- Name new files in lowercase with hyphens, without spaces or brackets.

Before opening a pull request, run:

```bash
python scripts/qa-check.py
```

## Contributing

1. Fork the [repository](https://github.com/CSI-DBIT/csi_website).
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR-USERNAME/csi_website.git
   ```
3. Create a branch named `yourName-featureName`.
4. Make your changes, test them locally and commit with a clear message.
5. Push the branch to your fork and open a pull request against `master`.
6. Address any review comments. Delete the branch after it is merged.

## Deployment

**Merging into `master` deploys the live site automatically.** Merge only after review.

## Contact

- Email: [csidbit@gmail.com](mailto:csidbit@gmail.com)
- [Instagram](https://www.instagram.com/csidbit/) · [LinkedIn](https://www.linkedin.com/company/computer-society-of-india-csi-dbit) · [YouTube](https://www.youtube.com/c/CSIDBIT) · [X](https://twitter.com/csidbit) · [Facebook](https://www.facebook.com/csidbit/)