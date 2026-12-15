# Portfolio maintenance

The static portfolio is published from `main:/docs` using GitHub Pages. No database or backend is required.

## Add a project
The showcase is intentionally curated; making a repository public does not automatically add a card.
1. Add an accurate project description, repository link and optional verified demo or screenshot to `docs/index.html`.
2. If it should appear in the activity snapshot, add its public repository name to `scripts/refresh-portfolio-activity.mjs` and update the matching allowlist in `docs/assets/portfolio.js`. Refresh the JSON snapshot and update relevant tests.
3. Test, review the change in a pull request, and merge.

## Local preview
Run `python -m http.server 8080 --directory docs` and open http://127.0.0.1:8080/.
Run `node --test tests/portfolio-demo.mjs` for logic tests.
With Chrome and Playwright installed, run `node tests/portfolio-browser.cjs` for browser checks.

## Activity
The daily scheduled workflow reads public metadata for the curated repositories and updates only `docs/data/activity.json`. The site uses the local snapshot and, on the production host, attempts one fetch of the public raw JSON cache. Failed refreshes retain the last good snapshot. Dates refer to repository pushes, not contributions. GitHub Actions permissions and branch rules can prevent scheduled updates.

The two browser demos use fixed first-party URLs in an on-demand same-origin iframe. Third-party frames are not permitted. Fonts and images are hosted locally; font license notices are in the assets folder. No visitor tracking or backend.
