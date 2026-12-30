# Berlin Now 0.7.0

Explore all 12 districts and 97 localities, see a district in motion and check the public notices that concern it. The map opens in English. Choose Deutsch or 한국어 beside the weather button or in the news window. The choice applies to the map and reports and is saved in this browser when storage is available. The separate Alexanderplatz desktop pilot is still included.

## Open the map

The standalone release **Berlin-Now-0.7.0-Map.html** starts offline. Open it in a browser. The weather menu can connect to Open-Meteo. The news panel can fetch German Weather Service (DWD) warnings and Berlin traffic notices. The optional local edition adds police and city releases, measured air quality and the regional pollen forecast. The WC directory works offline.

For the local edition, extract the complete live archive first. On macOS open **Berlin-Now.command**. From a shell run `./Berlin-Now.command` in the extracted directory. The basic reader is also available with `python3 -B tools/briefing.py`. Python 3.10 or later with Europe/Berlin time zone data is required. The server listens only on 127.0.0.1. It opens the live view in the default browser. Close the terminal or press Ctrl+C to stop the server. No account is needed.

### Local translation

Run **Install-Translations.command** once for on-device translation of free text from German to English or Korean. Reopen **Berlin-Now.command** after installation. On macOS, use Python 3.12 to 3.14 and a C++ build toolchain. The installer uses a private virtual environment and downloads a [Hy-MT2 model](https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF) of about 1.13 GB plus the runtime. Neither is included in the release. No external translation service or account is used. Known terms and some headline patterns work with just the basic reader. Unavailable or rejected translations keep the German text. Open **Original in German** to compare a translation with its source.

### Build from source

For a source checkout, use Node.js 24 or 26, npm and the same Python installation. Run these commands in `projects/berlin-now`.

```sh
npm ci
npm test
npm run test:reader
npm run build
npm run live
```

The build produces `dist/map/explore.html` and the separate pilot in `dist/index.html`. The two files work independently. Run `npm run dev` and open `/explore.html` for frontend development. Use the Python reader to access the Berlin.de indexes and optional local translator. There is no deployed service.

## Explore Berlin

- Hover over a district or its card to see the same boundary highlighted. Select anywhere inside to open the whole district. Grey municipalities outside Berlin, including Potsdam, give orientation only.
- Green counts summarize notices in a district. On the street map, colored lines show published road sections. Solid red means in effect and dashed violet means planned. Select a street label to read its notice. A headline preview opens the corresponding item in the list. When a traffic description has unfamiliar conditions, it stays in German to preserve dates, directions and exceptions. Police and district office announcements retain their district scope.
- Each district has a representative scene. Select a locality in its inset or the adjacent list, or use the district map button for a map of the full district. A shared German name such as Mitte can represent a district or a smaller locality. Check **구** for districts and **동네** for localities.
- Press `/` or select **Search / WC**. Search by Korean area name, German name, locality code or street. Street results identify a representative segment in one locality. House numbers and navigation are outside the map's scope.
- Drag, pinch or use the wheel. The arrow keys pan. The plus and minus keys zoom. Press 0 to see all of Berlin, or use browser Back to restore a previous selection. Example links are `#district-09`, `#area-09` and `#area-0910`.
- For a quiet view, enter a scene and press F. Use the left and right arrow keys to visit other districts. Escape closes this view. The clock uses Berlin time. Space pauses or resumes visible motion when the map has focus. Reduced motion starts paused.
- People, trains, boats and road traffic are animated simulations. The illustrations compress distance and perspective. The scale bar applies only to the geographic map.

### Before heading out

- Open the weather menu to see the apparent temperature, daylight window and the precipitation total over eight 15-minute intervals. Select a bar for its time range and amount. The current interval may already be underway. The percentages below the hourly temperatures describe the preceding hour. A model total of zero can coincide with a chance of precipitation.
- In the local edition, open the live weather panel to check the nearest active air station to the area's forecast point. The time and station type apply to that instrument. Expand the pollen section to compare today's and tomorrow's forecasts for eight pollen types across Berlin and Brandenburg.
- Use **WC** on a street map or **Search / WC** and **Public toilets** on the overview. Select a district, a neighbourhood or all Berlin. Combine free, accessible, changing table and 24-hour filters. Distances are straight lines from the map centre. Select a venue to show its published coordinates. **Google Maps** opens walking directions to that destination in a new tab only when requested. Hours and fees are directory entries. Check current access on site. Some exceptions remain in German.
- Open the news panel and choose **District events** to see the relevant official calendar. Changing the area changes the link even when news feeds are off. A neighbourhood uses its parent district calendar.

See [source choices, maintenance and verification](PHASE-7.md).

### Weather and public notices

Use **Use current weather** for model conditions and up to six hourly entries. An area uses one fixed representative coordinate. The overview in the local live edition uses central Berlin. The app never asks for device location. **Preview effects** changes the artwork locally. Try `/?preview=rain#district-12` for the Tegel promenade, `/?preview=snow#district-04` for the palace gardens or `/?preview=wind#district-07` for the airfield. These links open without contacting public feeds. Snow, wet surfaces, ripples and moving leaves are visual simulations. A failed refresh or a model time at least 30 minutes old hides the temperature and removes precipitation. Daylight follows local time when automatic weather is enabled. The weather control is separate from the public notice connection.

Open **Berlin news** or an area's news bar to filter by source, district or locality. **Connect feeds** turns on periodic checks. **Disconnect** stops them. The local link with `?live=1` starts both connections immediately. The same loopback address without the query starts offline.

The local reader uses public indexes and traffic and warning feeds. Publication dates describe releases. Police locations are shown at the reported district level. A road restriction may have a surveyed line and point. Check the original source for changes. This is a partial view of public notices and cannot replace emergency alerts or provide a neighborhood safety rating.

See [coverage, public sources and checks](PHASE-6.md), [boundaries](tools/map/README.md) and [streets, water and land cover](tools/map/CONTEXT.md).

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
- `src/explore/main.ts` coordinates area selection, projection and history. `cartography.ts` and `coverage.ts` render the map and its inset.
- `src/explore/reports.ts`, `feed.ts` and `bulletin.ts` interpret notices, manage their age and present them. `tools/briefing.py` serves the two local index endpoints.
- `src/explore/destinations.ts`, `scenes.ts` and `art/` supply the district illustrations, paths and animation layers.
- `src/explore/motion.ts` schedules the map animation. `src/explore/plaza-life.ts` provides the station paths and vehicles.
- `src/transit.ts` draws a yellow tram, an elevated train and passing cars. The routes use local pixels.
- `src/lighting.ts` controls lit windows, the fountain, lamps, foreground occlusion and clock band.
- `src/weather.ts` handles model validation, scheduling, daylight inputs, error recovery and storage.
- `tests/weather.test.ts` runs offline with mocked dates and HTTP results.
- `PLAN.md` records scope, delivery sequence and acceptance checks.

PixiJS uses WebGL with Canvas fallback. Development dependencies and exact versions are pinned in the lockfile. See THIRD-PARTY.txt for bundled dependency notices.

## Browser checks

Use an installed Chrome or Chromium browser. On macOS set `export CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'` if Chrome is there. The testing dependencies are separate from the map.

```sh
npm run build
npm ci --prefix tools/check
node tools/check/explore.cjs
node tools/check/regions.cjs --all
node tools/check/framing.cjs
node tools/check/continuous.cjs --stress
node tools/check/motion.cjs
node tools/check/life.cjs
node tools/check/shore.cjs
node tools/check/seams.cjs
node tools/check/tegel.cjs
node tools/check/map-weather.cjs
node tools/check/outdoors.cjs
node tools/check/bulletin.cjs
node tools/check/pilot.cjs --mock
node tools/check/pilot.cjs --scenarios
node tools/check/pilot.cjs --no-filter
node tools/check/zoom.cjs
```

The map checks above use offline or intercepted requests. For an explicit network check, start `npm run live`, then pass its printed URL as the last argument to `node tools/check/live.cjs --live`. Without a URL, this checks the standalone file only. `node tools/check/map-weather.cjs --live` checks representative model requests. `node tools/check/pilot.cjs --weather` exercises the separate pilot. The live checks depend on upstream availability. See [Phase 6](PHASE-6.md) for what was verified.

## Verification history

For Berlin Now 0.7.0 see the [outdoor information checks](PHASE-7.md#checks).

For the separate weather pilot on 2026-12-25, the TypeScript build and 15 offline weather tests passed. Chromium opened the local single-file release. All five pilot browser checks also passed against the local build in headless Chrome on macOS with Node.js 26. The live test matched a 7.2°C model reading to 7°C in the badge and on the sign. Browser tests also covered a failed update and recovery, a three-day cache, simulated clock jumps, cloudy nights, the rain fallback, preview alignment, the paused state and the 390 × 844 locator. Actual Mac sleep, Safari and an eight-hour energy and memory run remain unverified. The traffic schedule can change abruptly at 23:00.

The [Phase 2 prototype](PHASE-2.md) passed headless Chrome checks at 1440 × 900 and 390 × 844 with networking disabled. Both views opened and returned to the previous map position, including browser Back, keyboard and touch input. The test recorded zero external HTTP requests. Phone and touch checks used browser emulation. The original Tegel composition was superseded in Phase 6.

The [Phase 3 local build](PHASE-3.md) passed 20 tests including five camera checks. The map passed offline desktop, emulated touch and keyboard round trips. Physical phone and Safari verification remain open.


## Historical Phase 3.1

The approved C illustration is embedded at its native 1672 by 941 resolution in the offline map. The scene uses the same camera as the lake and street layer. It covers the illustrated core of the square, with a tighter footprint than the procedural study in blocks.ts. Its edges and landmark positions are approximate. This historical build predates the optional map weather in Phase 4.

Phase 3.1 used marker snapping. In Phase 6 the geographic point under the pointer stays fixed during wheel zoom. The Tegel check uses the pier coordinates at two viewport sizes and five pause durations.
