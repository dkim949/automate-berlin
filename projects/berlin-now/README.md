# Berlin Now 0.2.0

Explore two Berlin landmarks offline or check the time and model weather at Alexanderplatz. These are separate web pages. Neither needs an account or a backend.

## Explore Berlin

Open **Berlin-Now-Map.html** from the release. In a source checkout, run `npm ci` once and then `npm run build:map`. Open `dist/map/explore.html` in a browser. During development, visit `/explore.html` on the local Vite server.

The gray map shows places without a scene. Select either gold marker or its illustrated card to open a still. Alexanderplatz reuses the pilot illustration. Tegel shows a proposed view of the Greenwichpromenade on Tegeler See. Both images interpret the landmarks artistically. Use a transit operator for departures.

- Zoom using the wheel, two fingers, the controls or the plus and minus keys. Drag or use arrow keys to pan. Press 0 to reset.
- In a scene, the lower right button frames the station forecourt or the pier. Select the location inset, use Back or press Escape to return to the same map view. The hash links `#alexanderplatz` and `#tegel` open the scenes directly.
- The standalone map makes no external requests. No weather updates, device location, event feeds or traffic simulations start here. See the [map snapshot](tools/map/README.md) for official data, license, checks and maintenance.

## Alexanderplatz weather pilot

This single-scene desktop pilot shows when model weather was last updated. It uses a stylized illustration with simulated people and traffic.

### Run

If you have the prebuilt **Berlin-Now.html**, open it in a current desktop browser. A source checkout contains the build inputs only. The release includes the JavaScript, CSS, artwork and renderer. There is no account, deployment or installation step. For a stable browser storage origin, use the local development server below. Some file viewers and embedded mail previews block JavaScript or network requests. Download the file and open it directly in a browser.

With Node.js 24 or 26 and npm installed, run the following in the project directory (`projects/berlin-now` in the monorepo).

```sh
npm ci
npm test
npm run dev
```

Open the loopback address Vite prints. To create another standalone build, run `npm run build` and open `dist/index.html`. The app requests the public weather API directly. It does not send the device's location or include analytics. There is no backend or database.

### Controls

| Action | Key or control |
|---|---|
| Return to Berlin time and model weather | 0 or 현재 |
| Preview sunny, cloudy, night, rain or snow | 1 through 5, respectively |
| Open weather and time presets | Weather badge at the upper left |
| Toggle the station study | Z or the magnifier |
| Pause or resume scene motion, leaving the clock running | Space with the scene focused, or pause button |
| Enter or leave fullscreen where supported | F or fullscreen button |
| Close the weather menu | Escape |

Hover or focus the magnifier to preview the station area. Activate it to zoom. The gold frame in the overview shows the visible portion. Select the overview to return to the plaza. Reduced motion skips the transition. Append `#study` to the page URL to start with the 768 by 432 station crop at (640, 480). It uses the same scene with three walkers and one tram. This shortcut is for evaluating the pilot. Free camera navigation is outside the scope.

### Data

[Open-Meteo DWD ICON](https://open-meteo.com/en/docs/dwd-api) supplies model data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The pilot uses Alexanderplatz at 52.5219 N, 13.4132 E as a fixed representative point. It rounds temperatures, groups weather codes into four scenes and computes a light transition around sunrise and sunset. It never presents model values as station observations. The free endpoint is intended for non-commercial use. Check [service terms](https://open-meteo.com/en/pricing) before public use.

The client requests weather every 15 minutes while visible. It keeps only the latest valid response in localStorage. If storage is blocked it works in memory. Hiding the tab stops rendering and cancels pending requests.

Reloading a cache due for refresh keeps the weather hidden until revalidated. The clock checks model age every second. If a refresh fails or the model time is at least 30 minutes old, the badge shows a question mark and the last model date and time in Berlin. The badge and building sign both hide the temperature. Rain and snow stop and the scene uses neutral lighting until a current reading arrives. The clock keeps running. If today's solar times are missing or over 12 hours old, daylight defaults to 07:00 to 19:00 local time.

Returning to a tab, focusing the window or reconnecting checks whether a refresh is due. A local timer also checks once per minute in case the machine wakes without a browser event. These checks do not increase the normal network request rate. Consecutive failures retry after 1, 2, 4, 8 and then 15 minutes. Reconnecting retries a failed or stalled request immediately while visible, with a one-minute wait if that fails.

Source and terms checked 2026-12-25. The project maintainer should repeat the live smoke check when the forecast schema changes, review the [terms](https://open-meteo.com/en/terms) before distribution changes and run the offline suite on each change. The normal visible-tab cadence is four requests per hour before any failure retries.

## Project map

- `src/day.png` is the generated static background derived from the approved artwork. Its layout is approximate.
- `src/main.ts` controls the clock, presets, local weather presentation and keyboard shortcuts.
- `src/camera.ts` projects one station viewport onto the main scene and locator.
- `src/scene.ts` assembles the PixiJS stage, render layers, textures, rain and snow.
- `src/people.ts` builds an in-memory pixel atlas and walks the characters on plaza paths.
- `src/transit.ts` draws a yellow tram, an elevated train and passing cars. The routes use local pixels.
- `src/lighting.ts` controls lit windows, the fountain, lamps, foreground occlusion and clock band.
- `src/weather.ts` handles model validation, scheduling, daylight inputs, error recovery and storage.
- `tests/weather.test.ts` runs offline with mocked dates and HTTP results.
- `PLAN.md` records scope, delivery sequence and acceptance checks.

PixiJS uses WebGL with Canvas fallback. Development dependencies and exact versions are pinned in the lockfile. See THIRD-PARTY.txt for bundled dependency notices.

## Optional browser smoke checks

The `tools/check` directory is independent of the app. It uses Playwright Core with a Linux test browser. On macOS, run `export CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'` if Chrome is installed at that path. The regular app does not require the test dependencies.

```sh
npm run build
npm ci --prefix tools/check
node tools/check/pilot.cjs --mock
node tools/check/pilot.cjs --scenarios
node tools/check/pilot.cjs --no-filter
node tools/check/pilot.cjs --weather
node tools/check/zoom.cjs
node tools/check/explore.cjs
```

The five pilot checks cover controls and presets, weather failure and recovery with a simulated clock, rain without Canvas blur support, a live network reading and viewport alignment. Only the live check requires internet access. It checks model age, temperature, the weather icon, text drawn on the sign and visible motion. The sixth check exercises the offline map. Append `--release` to use `Berlin-Now.html` or `Berlin-Now-Map.html` in the project root. The browser tests write screenshots to the check directory.

## Verification and next milestone

On 2026-12-25, the TypeScript build and 15 offline tests passed. Chromium opened the local single-file release. All five pilot browser checks also passed against the local build in headless Chrome on macOS with Node.js 26. The live test matched a 7.2°C model reading to 7°C in the badge and on the sign. Browser tests also covered a failed update and recovery, a three-day cache, simulated clock jumps, cloudy nights, the rain fallback, preview alignment, the paused state and the 390 × 844 locator. Actual Mac sleep, Safari and an eight-hour energy and memory run remain unverified. The traffic schedule can change abruptly at 23:00.

The [Phase 2 prototype](PHASE-2.md) passed headless Chrome checks at 1440 × 900 and 390 × 844 with networking disabled. Both views opened and returned to the previous map position, including browser Back, keyboard and touch input. The test recorded zero external HTTP requests. Phone and touch checks used browser emulation. The Tegel composition still needs visual approval before final artwork.
