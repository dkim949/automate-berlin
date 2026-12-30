# Apartment Layout Planner

[Open the live planner](https://dkim949.github.io/automate-berlin/projects/apartment-layout-planner/) · [Check fit](https://dkim949.github.io/automate-berlin/projects/apartment-layout-planner/#fit) · [Sample plans](https://dkim949.github.io/automate-berlin/projects/apartment-layout-planner/#examples)

Will your furniture fit in a Berlin flat, and can you still use the doors and move between rooms? Try a layout before you buy or move furniture. [Open the downloaded index.html](index.html) directly in a modern browser. No server, sign-in or installation is required. The interface supports German, English and Korean.

**Deutsch** · Öffne `index.html` lokal. Mit **Passt es?** ein Möbelstück testen. Unter **Neuer Raum** Maße eingeben oder einen Grundriss laden. Eine Wand auswählen und eine Tür einfügen. Unter **Prüfen** einen Weg und die benötigte Breite festlegen.

**한국어** · `index.html`을 브라우저에서 열고 **가구 맞춰보기**에서 방과 가구 치수를 비교하세요. **새 공간**에서 직접 시작할 수도 있습니다. 평면도를 올렸다면 실제 길이를 아는 두 점으로 축척을 맞추세요. 벽을 선택해 문을 추가하고 **점검**에서 통행할 두 지점과 필요한 폭을 지정하세요.

## Check a piece before moving it

Open [Check fit](index.html#fit) in your local copy. The first visit starts with an **Empty room**. After editing a plan, **Current plan** is the default. Example sizes must be replaced with actual measurements.

1. For a reproducible exercise, use a 180 × 240 × 255 cm room. Paste `210 × 92 × 83 cm` into the furniture **Width** field, and set **In front** to 60 cm. Width, depth and height are in that order. The room fields take width, length and ceiling height. Bare values mean cm. The fit dialog also accepts `2,1 m`, `2.1 m` and `600 mm`, down to 1 mm precision.
2. At 0° the sofa exceeds the room width by 30 cm. At 90° it fits against the right wall with 88 cm in front, leaving 28 cm beyond the 60 cm requested. Change the request to 89 cm to see the 1 cm shortfall. No other angles or obstacles are tested in this empty-room comparison.
3. **Start with this room** replaces the working plan and reference images. Existing saved layouts remain. Use **Undo** immediately to restore the previous space or export a backup before starting. **Current plan → Find positions** keeps other pieces in place. Choose a preview before adding the next piece.
4. Choose **Door** in the top tools to add an inward-opening door to any outer edge. Set width, offset from the left or top, and hinge. The preview highlights a blocked swing. Doors and windows cannot overlap on an edge. A room can have up to 24 perimeter doors. Adding one does not model any space outside the room.
5. Under **Check**, select an obstruction to jump to a movable piece. In **Edit**, use **Find another spot** or set a sliding distance. Arrow values measure how far the selected piece can translate to first contact in each direction. These distances account for the drawn walls, open leaves and other solid furniture. Door arcs, requested use zones and paths are checked again after a manual move.

On a phone, use the bottom bar for **Check fit**, **Furniture**, **Edit** and **Check**. Tap a piece to rotate or find another spot. Pinch or pan with two fingers. On a laptop, use the mouse wheel and drag empty space to pan.

### What the suggestions can tell you

A search checks one item at a time. It considers quarter turns relative to the starting angle, nearby obstacle edges and a bounded grid. It ranks candidates by movement or wall proximity and passes finalists through the same evaluator as manual edits. A configured route must have a verified path. Existing, unrelated issues can remain and are counted. The preview shows up to three options. Green marks the proposed position and a dashed outline marks the original. Locked and hidden items cannot be moved by a suggestion.

An empty result means the search did not verify a suitable position. It can miss narrow gaps and other orientations. A reference image supplies no automatic walls. Trace them before checking. Check real clearances, delivery through doors and the stairwell separately.

See [the product review and user pilot](product.md) for target users, competing tools, public evidence, limitations and the next validation task.

## Explore without a floor plan

Open **Examples** (한국어 **평면도 예제**, Deutsch **Beispiele**) or use [the gallery](index.html#examples) in a downloaded copy. Switch between furnished and fixed fixtures, then compare the A–B path at 70 and 120 cm. Each choice runs the same geometry checks as the editor. These widths illustrate how changes affect reachability.

| Example | Model footprint | What to try |
| --- | ---: | --- |
| 1-Zimmer studio | 32 m² | Check whether the entrance and sleeping area stay connected. |
| 2-Zimmer with separate kitchen | 48 m² | Move a bench in front of the living-room door. |
| 3-Zimmer family flat | 68 m² | Try opening the bedroom door with a chair behind it. |
| 4-Zimmer shared flat | 88 m² | Test the route between the kitchen and a bedroom. |
| Berlin WBS 70 study | 66 m² | Compare the historic sketch with the adapted model. |

**Edit in new tab** creates a fresh temporary copy with your chosen settings. It leaves the main editor, uploads and local autosave intact. Demo changes are in memory. Use **File → Save without images** to download an editable JSON before reloading or closing the tab. Open it later using **File → Open project**.

### Why these examples

The four modern layouts are original exercises. Their areas are the whole model rectangle. The gallery counts bedrooms and living rooms. It excludes kitchens, bathrooms and halls. In the [Berlin 2025 stock report, page 7](https://download.statistik-berlin-brandenburg.de/5873de3e9ba8a702/16408c55cff3/SB_F01-01-00_2025j01_BE.pdf#page=7), 698,426 of 2,069,432 homes had three statistical rooms (33.8%) and 540,339 had four (26.1%). The [official definition, page 9](https://download.statistik-berlin-brandenburg.de/b670d4d19f392ff0/1dd7eb803ba9/MD_31231_2025.pdf#page=9) includes separate kitchens. The default two-room example with a separate kitchen illustrates that distinction. Counts do not establish which exact floor plan is most common. Source — Amt für Statistik Berlin-Brandenburg, [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/), shares calculated from reported counts.

The fifth model adapts [WBS 70.svg](https://commons.wikimedia.org/wiki/File:WBS_70.svg) by t.woelk (original) and Malyszkz (vector), released into the public domain. The sketch view retains its major wall, entry and loggia paths. The editable study uses rounded proportions, an assumed 660 × 1000 cm rectangle, simplified entrance, no balcony, and illustrative doors, windows and furnishings. The 66 m² model area is not the measured area of the museum flat. See [Berlin’s museum description](https://www.berlin.de/museum/3110025-2926344-museumswohnung.html).

### Independent image checks

Public [WBG Köpenick Nord plans](https://www.koepenick-nord.de/unsere-wohnungen.html) are test references only. The project does not redistribute those images. Accessed 2026-12-26 along with the sources above. In offline Chrome the test loads each image, calibrates one manually identified length and checks a perpendicular printed dimension through **Measure**.

| Reference | Calibration | Printed check | Tool result | Difference |
| --- | ---: | ---: | ---: | ---: |
| WBS 70, 1 room | 447 cm | 345 cm | 344.7 cm | 0.09% |
| Q3A, 2 rooms with balcony | 536 cm | 341 cm | 342.6 cm | 0.47% |
| WBS 70, 3 rooms with balcony | 579 cm | 354 cm | 355.2 cm | 0.34% |
| WBS 70, 4 rooms with loggia | 578.5 cm | 349.5 cm | 350.6 cm | 0.31% |

These checks cover four specific images and pixel selections. They do not measure real buildings, validate automated recognition or guarantee precision on other drawings. For changed source images recheck labels, tick coordinates and hashes before updating tests.

With Playwright and Chrome available, `node scripts/gallery-check.cjs` tests all five examples offline. For optional reference checks, `node scripts/reference-check.cjs --fetch-wbg` fetches four pinned PNGs to the test process in memory. The editor itself stays offline. The script skips without that explicit flag.

## Try it in a minute

1. Open a fresh copy or use **File → Load example**. Loading the example replaces the current room and reference pictures. Save important work to JSON first.
2. In the fictional apartment, the 70 cm path from A to B crosses a swing door. Change **Check → Required width** to 120 cm. This route can no longer be verified. Undo to restore 70 cm.
3. Save a layout. Select the wardrobe above the small office and change **Front clearance** from 30 to 60 cm. Its requested space now meets the bedside table. Check the note and compare the two summaries under **Layouts**.

## Use your own measurements

- **New room** takes interior width, depth and ceiling height in cm. Under **Plan & photos**, import a PNG, JPEG or WebP plan and select a known segment with **Set scale from two points**. Crop margins before using image bounds as the room. Check a second known length with **Measure**. Perspective photos are references only. The app does not infer distances from them.
- Use **Wall** to mark both endpoints of a partition. Select it, choose **Add door**, and edit the offset from its first point, clear opening, hinge and swing side. One door per segment is supported. Divide longer runs into segments for more openings. Use **Window** to pick two points along an outer edge. The tool projects them onto the nearest parallel side.
- Drag items from **Furniture** or add a custom piece. Use actual measurements. Press R to rotate and use arrow keys to nudge, Shift for 10 cm steps, and Ctrl/Cmd+Z to undo. A locked rectangular piece can represent a fixed obstacle such as a radiator. **Hide** only affects the display. Hidden items still occupy space.
- Set front clearance on a piece. The dashed area rotates with it. Pick two floor points using **Route** and set a width under **Check**. The first-person body width is a separate control. **3D view** and **Walk** use the same wall openings.
- Use **Save layout** for up to 24 snapshots. The current and saved checks are listed under **Layouts**. **File** offers editable JSON, PNG and browser print, including Save as PDF where available. Printouts fit the page. Refer to the marked dimensions and scale bar.

## Privacy and data

The editor works locally. Its content security policy blocks network connections. Layouts and language may persist in this browser profile. File-URL storage varies by browser. Keep a JSON backup.

- Autosave and default JSON exclude images. They still include dimensions, labels and all layout snapshots. Review before sharing. Only **Save with images** embeds the floor plan and reference pictures. Reference images are shared across snapshots.
- PNG and print omit imported images and project names, but still reveal the drawn layout. Keep real projects, addresses, photographs and exports outside this repository.
- The default example is synthetic. The gallery also includes a public-domain study. Starter furniture dimensions are illustrative. No municipal records or external data services are used. All calculations rely on user measurements.

## What the checks mean

- The shell is rectangular with straight interior walls. Floor geometry uses cm, X right and Y down. Positive rotation is clockwise. An exact boundary touch is permitted. Curves use polygon approximations. A rug does not block walking. Seats can tuck partly under tables until the seat centre enters the table footprint.
- A door swings through 90° and has a 3 cm leaf. An obstructed swing closes that opening for routing and walking. The 2D plan keeps the attempted swing visible in red. A window is a marker, with a warning for a tall item in the 14 cm strip below it. Furniture fronts point along local positive Y. Use areas may overlap each other. These are editable planning assumptions or model conventions, not official standards.
- The walking check tests the full width of a moving disc along each segment. It tries a direct path and then a bounded grid with obstacle tangencies. A proved barrier, insufficient endpoint space and an inconclusive grid search have distinct results. The grid step appears when used. Check narrow or complex geometry manually.
- Results are planning aids. Verify dimensions, height, handles, thresholds, installation space and movement on site. Checks do not certify accessibility, fire safety or building compliance.

## Development

The standalone entry point is generated from `src/index.html` and the JavaScript and CSS sources. Use Node.js 20.6 or later and npm. From this directory, for a fresh development checkout run

```sh
npm ci
npm run check
```

`npm test` runs the Node tests. `npm run build` regenerates `index.html`. If Playwright and Google Chrome are already available, run `node scripts/browser-check.cjs` to exercise the local file in an isolated offline browser with synthetic inputs. The test substitutes the native print dialog and checks the PDF via Chromium.

- `src/project.js` validates portable `apartment-layout-planner/2` documents and migrates `floorplan-studio/1` inputs. Current IDs are validated per snapshot. Optional `entries` describe perimeter doors. Earlier versions of the editor can omit them when resaving, so keep the updated HTML with new files. Unknown versions are rejected.
- `src/engine/evaluate.js` exposes the DOM-free `evaluate(plan)` entry point. Hard violations, advisory warnings, route evidence and feasibility are separate. `src/engine/fit.js` proposes single-item positions and reuses this evaluator before presenting candidates. `src/engine/gaps.js` computes translation limits by intersecting the projected contact intervals.
- `src/engine/structure.js` derives walls and door leaves. `geometry.js` handles rotated footprints, placement and collisions. `routing.js` checks walking paths. `src/plan.js` renders SVG and `src/view.js` renders 3D. `src/export.js` builds printable diagrams.
- Keep the data model, collision outline, 2D icon and 3D representation in sync when adding catalogue pieces. Extend tests first for changes to conventions. Rebuild and rerun browser checks before sharing the HTML.

## Verification on 2026-12-30

- The generated 709 KiB HTML opened offline in Chrome on macOS. All 57 Node tests passed with Node 25.6.1 and the pinned dependency versions. The local verification process used existing packages without an install.
- `node scripts/fit-check.cjs` covered typed and pasted dimensions, a 1 cm deficit, both orientations, exact sliding distances, an obstructed room door, single-item suggestions, undo, reload and a temporary example tab. It simulated touch gestures and checked horizontal overflow at 27 viewport sizes in each of the three languages. All 81 combinations passed after correcting the narrow German footer.
- `node scripts/browser-check.cjs` and `node scripts/gallery-check.cjs` passed against the built file, including the five examples, image privacy checks, 3D views, project backup, PNG and a single-page PDF. The editor made no HTTP requests during the offline checks.
- `node scripts/reference-check.cjs --fetch-wbg` reproduced the four printed-length checks above. Only this separate test process fetched external files.
- Physical phone ergonomics, Safari, external delivery routes, actual households and adoption have not been tested.

Dependencies checked 2026-12-26 against the local lockfile and bundled notice. [Three.js 0.180.0](https://www.npmjs.com/package/three/v/0.180.0) is distributed with its MIT notice in the generated page. [esbuild 0.27.7](https://www.npmjs.com/package/esbuild/v/0.27.7) is build tooling. No scheduled data refresh is required.
