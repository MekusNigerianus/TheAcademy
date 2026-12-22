# Academy

A deliberately non-addictive soccer and manga inspired habit-building app for children. The public repository contains generic defaults and fictional test fixtures only. It does not contain real family details.

## Current status

Development prototype, not a release. The Today routine UI and an isolated SVG artwork review are available. Scoring, mastery, weekly match records, stage unlock queue, homework task logic, focus timer, schedule/calendar, setup imports, weather, parent PIN/backup and summary modules have regression coverage. The full child and parent screens, production artwork and environment integration, calendar-feed retrieval and full acceptance tests remain outstanding. The five environment studies and local OFL fonts are available in the isolated review.

## Run locally

No production build step. From the repository root, use `python -m http.server 8000`, then open `http://localhost:8000/`. The SVG review is at `/review/` and deliberately separate from the child app.

Run unit tests: `node --test tests/*.test.mjs`.

Run current Playwright smoke tests:
```sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tests/browser_smoke.py
```

The browser test produces screenshots in `test-results/`; it tests both iPad viewports and a disposable HTTPS server for the offline shell. The GitHub Actions workflow runs the regression suite and browser smoke tests. Full feature acceptance requires later browser tests after UI integration.

## Privacy

All app state is designed to remain in localStorage under `academy.v1`. A parent PIN is a casual local gate, not encryption. Do not treat it as a security boundary against someone with device or browser developer access.

Only generic source and fictional test data belong here. Do not commit private family setup files, child details, PINs, backups, calendar-feed URLs, summary deployment URLs or credentials.

The local setup importer accepts an allowlisted JSON object with `academySetup: 1` and optional `routines`, `events`, `school`, `weather`, and `season` keys. It cannot inject XP, identity, PIN or arbitrary progress. Create the actual family setup privately, not in this repository. The first-run and parent UI must be connected before the family can use the importer in the app.

The optional [weekly-summary integration](integrations/README.md) sends aggregate counts only and requires explicit parent opt-in, a private token and a Google Sheet. No account or paid service is required for the app itself. Weather will use Open-Meteo when a parent chooses a town or device location. No analytics or ads.

## GitHub Pages and iPad install (after release sign-off)

1. In GitHub repository Settings > Pages, choose Deploy from a branch, main, /(root).
2. Wait for Pages to publish and verify the HTTPS URL. The service worker is registered only on HTTPS. The manifest uses relative paths so it works under a repository subpath.
3. On the iPad, open the Pages app URL in Safari. Choose Share > Add to Home Screen.
4. Open the installed app, complete first-run setup, and import the private family setup file when the feature is available.
5. Verify offline use, local persistence, and optional parent integrations on the actual device.

The presence of a manifest and cached app shell does not establish deployment or full release readiness. Artwork, settings and all required acceptance cases must be approved and verified before release.
