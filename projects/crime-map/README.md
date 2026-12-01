# Berlin Crime Map

Which records are shown for a district, and where can I read the original? This project preserves the former standalone Berlin Crime Map: its Next.js/Leaflet dashboard, FastAPI service, collectors, and database schema. **The supported run here is a local, read-only demonstration with synthetic data, not a live feed.** For current publications, use the [Berlin Police portal](https://www.berlin.de/polizei/polizeimeldungen/).

## Run the map locally

Start in `projects/crime-map/` with Python 3.11 and Node.js 24+. No API keys, location permission, database, or Vercel account are required. The demo has one clearly marked synthetic record in Mitte, with no street address or coordinates.

1. Start the read-only example API in a terminal:

   ```sh
   python3.11 -m venv .venv
   .venv/bin/python -m pip install -r tests/requirements.txt
   .venv/bin/python -m uvicorn fixture_api:app --app-dir tests --host 127.0.0.1 --port 8000
   ```

2. In a second terminal, from the same project directory:

   ```sh
   cd frontend
   npm ci
   npm run dev -- --hostname 127.0.0.1 --port 3000
   ```

3. Open `http://127.0.0.1:3000/`, leave the time filter on **All**, and choose **Mitte**. Open the example to see that it is fictional. Choose **Spandau** for the empty case. `?lang=en` opens the English view. The build downloads Google fonts; the map normally requests CARTO/OSM basemap tiles. Neither is an incident source.

A district's color compares **records loaded for the current selection**. It is not a crime rate, a risk estimate, or a guide to where it is safe to go. Zero records does not mean zero incidents. A bike-theft point, when shown with real data, represents an area, not an actual incident address. See [sources and attribution](sources.md).

## Verify and maintain

```sh
# Project root; use the fixture environment from step 1
.venv/bin/python -m unittest discover -s tests -p test_fixture.py -v
.venv/bin/python -m unittest discover -s tests -p test_boundaries.py -v
(cd frontend && node --test tests/*.test.mjs && npm run build && npx --no-install tsc --noEmit)
```

To check the historical backend separately, install `backend/requirements.txt` in **another** Python 3.11 virtual environment and run `python -m unittest discover -s tests -p test_legacy_api.py -v` there. That test calls `/health` and checks that reports stay off without a database. Do not copy production credentials. Review dependencies, data rights, freshness, and privacy before considering a real deployment; the [resident-usefulness question](https://github.com/dkim949/automate-berlin/issues/1) remains separate.

## What moved (and what did not)

- Source snapshot: [`dkim949/dk-crime-map@5eb1a55`](https://github.com/dkim949/dk-crime-map/tree/5eb1a55667bbb991e63adf49ae7f71e1db9c0333). Git history and previous reviews remain there. [Former README](README.legacy.md) and [former roadmap](TODO.md) describe the old system, **not** current services or instructions.
- `frontend/`, `backend/`, and `supabase/migrations/` preserve the application. The browser now defaults to a loopback API; report submission and pending-report reads are off by default. No report rows, production dumps, keys or hosting settings were migrated.
- The historical [Actions workflow](.github/workflows/scraper.yml) and [Render blueprint](render.yaml) are nested project references, not active monorepo automation. Do not copy them to the repository root or apply migrations to a real database as part of this demo. Vercel, Render and Supabase have separate lifecycles; moving the source does not move or delete their resources.
