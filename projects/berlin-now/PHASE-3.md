# Phase 3 | A continuous Berlin map

The 0.3.0 local prototype lets a resident explore the square and the lake without opening a different screen. The short test is to move from the TV tower across the station to the world clock, then zoom out, travel northwest and zoom back in on the Tegel landing. The two shortcuts are optional.

## Implementation decisions

1. **Keep one camera.** `src/explore/camera.ts` keeps the center in projected city coordinates and the scale in CSS pixels per map unit. Both paintings, street data, pins and locator use this view. The camera scales about the wheel location, the marker's base when a wheel gesture starts on a marker, or the moving midpoint of two touches. Keyboard zoom and the buttons use the center ring. Reset fits the city. Rotating preserves the center when the new bounds allow it.
2. **Test a short crossing first.** `src/explore/blocks.ts` draws a continuous 1800 × 1200 pixel field covering roughly 824 × 549 metres around Alexanderplatz. The tower, station, fountain and clock share one illustration. On phones the shortcut frames the tower and clock together. The original pilot artwork stays in the weather pilot because it uses a different perspective.
3. **Connect distant places.** `src/explore/cartography.ts` draws a local snapshot of Berlin. Streets and water provide orientation as the two illustrations shrink. Names remain above the artwork at intermediate zoom. Direction arrows indicate destinations outside the street view. Gray indicates unfinished pixel coverage. There are no activity or safety scores.
4. **Preserve shortcuts.** Only a deliberate marker or card activation adds a history entry. Back and Escape return to the saved camera and focus when possible. A drag of at least six CSS pixels, a second finger or a cancelled pointer clears the pending tap. A new gesture interrupts the automatic flight. Reduced motion skips the flight. Map zoom and pan replace the current history state after input settles.

The street and illustration layers remain in place when the location heading changes. The heading enters at 30 CSS pixels per unit inside the artwork and exits below 22 or outside its edge. The overlap prevents rapid changes near the threshold. Neither threshold moves the camera.

## Source and design limits

- See the [city frame](tools/map/README.md) and [street and water snapshot](tools/map/CONTEXT.md) for official catalog entries, license, simplification and refresh steps. The snapshot includes 97 localities, 9,363 major road links and 657 water features. There are 5,440 additional street and path records in the rectangular corridor surrounding the two sites. Minor streets outside that corridor are sparse.
- The plaza drawing uses simplified [ALKIS building outlines](https://daten.berlin.de/datensaetze/alkis-berlin-gebaude-wfs-728b368a) and [Detailnetz Berlin](https://daten.berlin.de/datensaetze/detailnetz-berlin-wfs-4f2045ef) from Geoportal Berlin, checked 2026-12-25 under [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). The Berlin monument register informed the [fountain](https://denkmaldatenbank.berlin.de/daobj.php?obj_dok_nr=09060092) and [world clock](https://denkmaldatenbank.berlin.de/daobj.php?obj_dok_nr=09020854) positions. Recheck these references when extending the drawing.
- The illustration uses a north-up ground plane, with artistic heights, paths, vegetation and vehicles. The [Tegel landing](PHASE-2.md) is a provisional composition located at the pier anchor. The waterfront and the fading edges of both illustrations may differ from the street map. Use the scale for geographic orientation only. This prototype provides no route guidance.
- Citywide detailed art, live traffic, weather, event feeds and location access are outside this map milestone. The existing weather pilot remains independently runnable. Both map paintings are created on startup. Revisit this choice before adding many more sites.

## Checks on 2026-12-25

Run `npm test`, `npm run build` and the two map browser checks in the [README](README.md). Browser evidence comes from headless Chrome on macOS, with networking disabled. Mobile and touch use Chromium emulation. The scripted journeys use the camera position to choose gestures.

| Check | Result |
| --- | --- |
| Unit checks and build | 5 camera tests and 15 weather tests passed. TypeScript and both single-file builds passed. |
| Short crossing | Tower, station and clock stayed on the same connected canvas. Computed canvas placement differed from the intended on-screen coordinates by less than 0.001 CSS px. |
| Wheel anchor | Largest measured drift over eight wheel inputs across detail levels was 0.67 CSS px, within the 2 px target. |
| Long crossing | Wheel and drag, keyboard, and simulated touch each completed a round trip via the street layer without activating a place control. |
| Gesture conflicts | 50 drags and 50 simulated pinches starting on a marker produced zero accidental launches. Both overview markers supported wheel zoom. |
| Size and navigation | 1440 × 900 and 390 × 844 passed shortcuts, detail, return, direct link and focus checks. The simulated 390 × 844 to 844 × 390 rotation moved the tested center by 0 CSS px. |
| Isolation | No external HTTP requests recorded. The weather build matches the prior local file byte for byte. |

Screen measurements test the camera transform. They do not measure survey accuracy, the alignment of every road across an illustration edge or the smoothness of every frame. Verify on a physical phone and Safari, and watch a first-time user try to reach the lake without using a shortcut before expanding the coverage.

## Phase 3.2 | Join the illustrations to the street map

Version 0.3.2 keeps the 1672 by 941 C study on its existing anchor. The older procedural study in blocks.ts is no longer used. The runtime draws the surrounding roofline and groves in plaza.ts. At Tegel, the ground in tegel.ts follows the water polygon and promenade from context.json. Update the local control points and rerun the shore test whenever refreshing that snapshot. The boat, dock, trees and buildings remain artistic, with no route or scale guarantee.

Cartography stays visible. An inset rectangle cannot guarantee an opaque scene under an irregular roof or shoreline. This costs a map redraw on every changed view. There is no continuous rendering loop at rest. The first portrait view at Tegel now shows the whole boat.

Run from the project directory after building, with CHROMIUM_PATH set as in README.

```sh
node tools/check/shore.cjs
node tools/check/seams.cjs --stress
node tools/check/tegel.cjs
```

On 2026-12-26 the offline Chrome run covered 10 round trips for each combination of two sites and two viewports (1280 by 720 and emulated 390 by 844). The frame probe checked canvas visibility, the base center pixel on changed views, and the difference between projected and drawn anchors. It recorded 2,711 callbacks, 1,208 changed views, no missing layers and less than 0.008 CSS px of drift. This does not measure geography accuracy or compositor smoothness. The ground matched the mapped water and land at all 40 sampled points before foreground painting. In the full scene the ship and jetty covered three probes. A rectangular perimeter initially missed the visible area at 20 points, so the final test follows both sides of the actual bank.

The 20 unit tests, map build, offline navigation and focus checks, wheel, keyboard and emulated touch crossings, 50 marker drags, 50 marker pinches and 10 paused wheel cases passed. Physical mobile and Safari checks remain open. The next visual pass should address the visible north roof join and make the western and southern road entrances legible.

## Phase 3.3 | Refine the entrances and center zoom

The 3.2 review found a line across the north roof, cut lane markings on the west and a blocked southern approach. Keep the same C composition. Draw the full roof plane, continue lanes toward the surrounding street axes and leave a path through the trees. The rail line disappears behind foliage. It does not show a surveyed railway outside the painting.

Button and keyboard zoom use a 210 ms transition with a center cue. Each extra press updates the destination. Dragging, pinching and wheel input take over the current view immediately. Reduced motion skips the transition. Fractional display scaling now uses the rounded canvas dimensions when projecting the base.

Run the 3.2 checks and `node tools/check/motion.cjs`. For screenshots from the boundary check, set SEAM_DIR to a local output directory. In the 2026-12-26 Chrome retest, all four viewport and place combinations passed fixed-center zoom, repeated commands, mid-transition drag takeover and reduced motion. The prior shortcut test read the scale before the transition began. Its updated assertions wait for the requested final scale and still verify the camera, focus and history. The 40 round trips produced 2,836 callbacks and 1,327 changed views, with no missing base or illustration and maximum measured anchor drift below 0.008 CSS px. Ground classification passed 40 of 40 probes. The navigation, paused-wheel, stress and unit tests from 3.2 passed again. The weather output is byte-identical to 0.3.1.

Review the transition on physical devices before expanding to another neighborhood. Gray areas lack complete street detail. The hand-painted entrances and perspective still differ from the map, and the water color change remains visible from a distance.
