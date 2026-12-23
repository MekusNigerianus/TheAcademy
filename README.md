# Academy

A deliberately non-addictive soccer and manga inspired habit-building app for children. The public repository contains generic defaults and fictional test fixtures only. It does not contain real family details.

## Current status

Integrated review candidate, not a release. The approved four-tab child layout, SVG renderer and five local painted environments are connected to persistent routines, homework, focus, progress, an illustrated weekly Chronicles archive, a drawing pad and parent settings. The isolated design review remains at /review/. Verify the current branch CI and obtain final release approval before merging into main. Live device and Apps Script delivery remain parent-side checks.

## Run locally

No production build step. From the repository root, use `python -m http.server 8000`, then open `http://localhost:8000/`. The SVG review is at `/review/` and deliberately separate from the child app.

Run unit tests: `node --test tests/*.test.mjs`.

Run current Playwright smoke tests:
```sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tests/browser_smoke.py
```

The browser test produces screenshots in `test-results/`; it tests both iPad viewports and a disposable HTTPS server for the offline shell. The GitHub Actions workflow runs the regression suite and browser smoke tests. The browser suite includes the integrated app, mocked weather and summary requests, first-run setup, PIN gate, staged tools, drawing and persistence, artwork review, both iPad viewports and HTTPS offline behavior.

## Academy Chronicles

A completed week produces one deterministic four-panel chapter from the recorded drill snapshots. Chapters preserve the chosen hero, wardrobe, environment and real progress; an archive selector opens earlier chapters. Reading adds no XP or rewards. The football finale uses the soccer kit; wizard scenes retain the chosen uniform. Drawings can appear as a separate personal sketch in a chapter, with a bounded deduplicated local archive to avoid excessive storage. Existing pre-upgrade matches are reconstructed from their surviving history and the hero available at migration; earlier character looks cannot be recovered.

## Privacy

All app state is designed to remain in localStorage under `academy.v1`. The generic evening routine includes putting screens away, not monitoring or blocking other apps. A parent PIN is a casual local gate, not encryption. Do not treat it as a security boundary against someone with device or browser developer access.

Only generic source and fictional test data belong here. Do not commit private family setup files, child details, PINs, backups, calendar-feed URLs, summary deployment URLs or credentials.

The local setup importer accepts an allowlisted JSON object with `academySetup: 1` and optional `routines`, `events`, `school`, `weather`, and `season` keys. It cannot inject XP, identity, PIN or arbitrary progress. Create the actual family setup privately, not in this repository. The first-run screen accepts the file; the parent Data tab can import it later. The School calendar tab supports manual dates and a direct, CORS-enabled HTTPS iCalendar feed with parent-reviewed all-day closure suggestions. Timed and recurring closures must be added manually. The parent Schedule tab can export the next 90 days as an offline .ics file with optional calendar app reminders, excluding known non-school days for school-only activities. Import once into the intended private Google Calendar; if the Apple Watch follows that calendar, check its notification settings. No Google sign-in or automatic calendar write is required.

The optional [weekly-summary integration](integrations/README.md) sends aggregate counts only and requires explicit parent opt-in, a private token and a Google Sheet. No account or paid service is required for the app itself. Weather uses Open-Meteo when a parent chooses a town or device location. No analytics or ads.

## GitHub Pages and iPad install (after release sign-off)

1. In GitHub repository Settings > Pages, choose Deploy from a branch, main, /(root).
2. Wait for Pages to publish and verify the HTTPS URL. The service worker is registered only on HTTPS. The manifest uses relative paths so it works under a repository subpath.
3. On the iPad, open the Pages app URL in Safari. Choose Share > Add to Home Screen.
4. Open the installed app, complete first-run setup, and import the private family setup file.
5. Verify offline use, local persistence, and optional parent integrations on the actual device.

The presence of a manifest and cached app shell does not establish deployment or full release readiness. Artwork, settings and all required acceptance cases must be approved and verified before release.


### Personal planning and recurring drills

Use **My tasks → Add task** for personal reminders. On day 7, custom personal
projects unlock; on day 14, personal quantity goals unlock. On day 28,
projects with a due date can spread their steps across days. Personal tasks
do not earn XP, contribute to matches, or enter the optional weekly summary.
Homework Helper assignments remain separate and can check the designated
homework drill. Finished personal items are available in a collapsed list;
remove old items to free space (up to 100 records).

In Coach settings → Routines, select Every day, School days or Specific days.
Specific days can also skip school holidays. A calendar-only activity in
Schedule does not count toward training. Routine changes refresh a day
only before its first completion/award; earlier snapshots stay intact.
Family setup files can optionally include a routine's `days` array of weekday
numbers (0=Sunday through 6=Saturday). Existing daily and school-only routines
continue to work. Backups include personal tasks and repeat rules. They remain
private to the device until the parent exports them.
