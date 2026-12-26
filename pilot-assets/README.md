# Running the local pilot checks

Open [the comparison](../pilots.html) directly in a browser. Keep the three project folders and `pilot-assets/` in their relative locations. There is no build, database, analytics, scheduled job or live feed behind any of these pages. Only the date validation, language switcher, presentation and test utilities are shared; each project owns its own data and decisions.

## Reproduce the checks

Run from the repository root. The model tests need Node.js; they do not install dependencies. They cover the three candidate projects and the shared calendar.

```sh
node --test pilot-assets/calendar.test.cjs projects/roadworks-changes/test.cjs projects/kieztag-check/test.cjs projects/participation-window/test.cjs
```

The browser suite is optional developer tooling, **not an app dependency**. Use Python 3.11 in a virtual environment outside the checkout. Install `playwright==1.65.2`, then either install its Chromium build or pass an installed Chromium/Chrome executable. Setup can require internet; the test itself runs on `file:` URLs with network access disabled.

```sh
python -m pip install 'playwright==1.65.2'
python -m playwright install chromium
python pilot-assets/browser_smoke.py -v
```

For an existing Chrome installation, skip the browser download and use `python pilot-assets/browser_smoke.py -v --browser '/path/to/chrome'`. Add `--screenshots /path/to/output` to capture the comparison page, desktop roadworks view and phone-width Kieztag view. Screenshots are optional and are not shipped with the app.

The suite tests the links and language switch, keyboard entry, the layout at 360 CSS pixels, date/time boundaries, all listed disposal categories, official destinations and the distinction between announcements and actual status. It fails on page/console errors or attempted HTTP(S) during local interaction. The checks do not click through and submit anything on the external sites. They do not measure screen-reader compatibility, resident task time, a physical reopening, actual collection or successful official submission.

## Verification record · 1 December 2026

- 15/15 Node tests passed (Node 25.6.1).
- 9/9 real Chrome tests passed with Python 3.11 and Playwright 1.65.2: no captured page/console errors or outgoing HTTP(S) during the tested local interactions. Both interface languages were checked at a phone-width viewport.
- All local links checked in the four HTML pages and eight Markdown documents resolved in the working tree. Each project's source notes passed citation-ledger validation. Dates, locations and item classes were checked against the district texts, not just against the JavaScript models.
- No resident study, continuous source monitoring or deployment was performed. The recommendation is a choice of what to test, not a claim of resident impact.

For an editorial update, compare the affected fields against the project’s dated source notes before changing the test oracle. A passing test that repeats the same mistranscription is not evidence of a correct address or deadline. Review the German and Korean display after updating the model. There is no automatic maintenance or publication.
