# Berlin Now 0.5.0

Watch trains leave Alexanderplatz, follow the sailing boats at Tegel, stroll through the palace garden or watch cyclists on the old runway. All four scenes share one offline map. People, traffic and wind are simulated. Weather is optional. The original Alexanderplatz desktop pilot is also available. Neither page needs an account or a backend.

## Explore Berlin

Open **Berlin-Now-Map.html** from the release. In a source checkout, run `npm ci` once and then `npm run build:map`. Open `dist/map/explore.html` in a browser. During development, visit `/explore.html` on the local Vite server.

Select Alexanderplatz. On a tall phone the camera opens on the station and world clock. Pan west to see the TV tower. Zoom out until the streets are visible, move northwest toward Tegel, then zoom into the landing. The camera stays on the same map. Visit the palace garden west of the station or the former airfield to the south. The four gold markers and illustrated cards are shortcuts.

- Use the wheel or pinch to zoom. Drag or use arrow keys to pan. Plus and minus ease around the center ring over 210 ms. Drag to interrupt, or enable reduced motion for immediate changes. Press 0 or use the locator to fit Berlin.
- The gold detail button alternates between a close view and the scene. After a shortcut, Back or Escape restores the previous view. Direct links use `#alexanderplatz`, `#tegel`, `#charlottenburg` and `#tempelhof`.
- Gray areas show the base map. The street scale disappears inside an illustration because the landmarks, perspective and details are stylized. Use a navigation service for directions.
- Select **움직임 멈춤** in the lower left or press Space with the map focused to pause the scene and precipitation. Select **움직임 재생** to resume. Reduced motion starts with a still scene. Zoom out or switch tabs to suspend animation. The weather menu still shows Berlin time.
- See [motion and artwork](PHASE-5.md), [weather and new places](PHASE-4.md), [camera design](PHASE-3.md), [city boundary](tools/map/README.md) and [street and water data](tools/map/CONTEXT.md).

### Map weather

The map opens with weather off. **날씨** opens a menu. Choose **현재 날씨 반영** and visit a landmark for its temperature, conditions and lighting. Reopen the menu to see the model time in Berlin. Choose **끄기** to stop. Escape closes the menu before it leaves the scene. **오프라인 미리보기** shows illustrative clear, cloudy, rain, snow or night effects without fetching data.

Only the current weather option requests data. It sends a fixed landmark coordinate to [Open-Meteo DWD ICON](https://open-meteo.com/en/docs/dwd-api) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The map never asks for device location. These are modeled conditions. Each place keeps one latest reading. Changing landmarks cancels pending work. A failed refresh or a model time at least 30 minutes old hides the temperature and removes weather effects until a successful update. The map stays usable. See the pilot data section for shared service terms and retry timing.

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
- `src/walking-atlas.ts` builds the walking poses shared by both pages. `src/people.ts` positions the pilot characters.
- `src/explore/motion.ts` schedules the map animation. `src/explore/plaza-life.ts` provides the station paths and vehicles.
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
node tools/check/continuous.cjs --stress
node tools/check/motion.cjs
node tools/check/life.cjs
node tools/check/shore.cjs
node tools/check/seams.cjs
node tools/check/tegel.cjs
node tools/check/map-weather.cjs
node tools/check/map-weather.cjs --live
```

The five pilot checks cover controls and presets, weather failure and recovery with a simulated clock, rain without Canvas blur support, a live network reading and viewport alignment. Only the pilot weather check and the map check with the live flag require internet access. It checks model age, temperature, the weather icon, text drawn on the sign and visible motion. The sixth check exercises the offline map controls and history. The seventh performs the plaza to lake round trip in three input modes. Its stress option repeats 50 drags and 50 pinches on a marker. Append `--release` to use `Berlin-Now.html` or `Berlin-Now-Map.html` in the project root. The map check prints its temporary screenshot directory. Pilot checks write screenshots under tools/check.

The map animation check uses an offline browser. It inspects the rendered traffic, checks pedestrian positions against selected obstacles and verifies pause, resume, precipitation, reduced motion and visibility changes. See [Phase 5](PHASE-5.md) for the visual checks and remaining device limits.

## Verification history

For the separate weather pilot on 2026-12-25, the TypeScript build and 15 offline weather tests passed. Chromium opened the local single-file release. All five pilot browser checks also passed against the local build in headless Chrome on macOS with Node.js 26. The live test matched a 7.2°C model reading to 7°C in the badge and on the sign. Browser tests also covered a failed update and recovery, a three-day cache, simulated clock jumps, cloudy nights, the rain fallback, preview alignment, the paused state and the 390 × 844 locator. Actual Mac sleep, Safari and an eight-hour energy and memory run remain unverified. The traffic schedule can change abruptly at 23:00.

The [Phase 2 prototype](PHASE-2.md) passed headless Chrome checks at 1440 × 900 and 390 × 844 with networking disabled. Both views opened and returned to the previous map position, including browser Back, keyboard and touch input. The test recorded zero external HTTP requests. Phone and touch checks used browser emulation. The Tegel composition still needs visual approval before final artwork.

The [Phase 3 local build](PHASE-3.md) passed 20 tests including five camera checks. The map passed offline desktop, emulated touch and keyboard round trips. Physical phone and Safari verification remain open.


## Phase 3.1

The approved C illustration is embedded at its native 1672 by 941 resolution in the offline map. The scene uses the same camera as the lake and street layer. It covers the illustrated core of the square, with a tighter footprint than the procedural study in blocks.ts. Its edges and landmark positions are approximate. This historical build predates the optional map weather in Phase 4.

Wheel zoom starting on a marker retains the ground anchor across pauses and direction reversals. Moving at least eight CSS pixels from the initial pointer location or changing navigation mode releases it. Run node tools/check/tegel.cjs after building to exercise two viewport sizes, five pause durations and intentional pointer movement.
