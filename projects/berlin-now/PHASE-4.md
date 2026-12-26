# Phase 4 | Four places and optional weather

A resident can visit the plaza, the lake, a palace garden and an open airfield without changing pages. At each stop they can check modeled weather, try a different sky or return to the previous view. The default trip must work offline.

## Implementation and maintenance

1. **Expand the map.** The palace gives the western part of the central map a distinct silhouette. The park extends the route south and puts a large open space between roads. The two new illustrations use native 960 by 1140 pixel canvases, with a central landscape crop for the cards. The portrait view includes more sky and foreground. The palace and field are perspective drawings anchored at a point. Only the surrounding base map carries a distance scale.
2. **Preserve navigation.** The existing camera, shortcut history, gesture handling and focus restoration serve all four sites. At small scales the labels spread out with leaders to the coordinates. Recheck pin overlap on small phones whenever adding a destination.
3. **Keep the default offline.** The map uses the shared weather client only after an explicit selection. A stable illustrated view starts a subscription after 350 ms. Leaving cancels the subscription and removes the reading. The next site uses its own key. The plaza shares its key with the pilot. With storage blocked, only the active subscription keeps a sample. The mode resets on reload.
4. **Show conditions.** Model sunrise and sunset control lighting. A date mismatch uses a 07:00 to 19:00 daylight fallback in Berlin. Rain and snow move above the map and below the controls. Reduced motion freezes precipitation. Hidden tabs suspend animation. The night layer follows the current illustration and is regenerated only when needed. Update the window colors and lamp positions in `lights.ts` when editing the art. The weather toggle does not import the pilot's simulated traffic or clock.

## Ground points

The following sources were consulted on 2026-12-26. Coordinates use WGS84. Keep the entries in `tools/map/import_berlin.py` and `src/weather.ts` aligned. Regenerate the map and rerun browser checks after any change.

| Site | Latitude | Longitude | Locality | Basis |
| --- | ---: | ---: | --- | --- |
| Alexanderplatz | 52.5219 | 13.4132 | Mitte | [Original pilot](PLAN.md) |
| Tegeler See | 52.5864839 | 13.2733066 | Tegel | [Pier study](PHASE-2.md) |
| Schloss Charlottenburg | 52.5209 | 13.2957 | Charlottenburg | [Palace location](https://en.wikipedia.org/wiki/Schloss_Charlottenburg), [garden reference](https://www.berlin.de/tourismus/parks-und-gaerten/3560428-1740419-schlosspark-charlottenburg.html) |
| Tempelhofer Feld | 52.473306 | 13.401389 | Tempelhof | [Park location](https://www.wikidata.org/wiki/Q2402748) |

The two new scenes and marker icons are drawn in code. The silhouettes, plantings, visitors, aircraft and lights are illustrative. No live activity is inferred. See [the street snapshot](tools/map/CONTEXT.md) for the airfield coverage check. See [Open-Meteo DWD ICON](https://open-meteo.com/en/docs/dwd-api) for the model source and [README](README.md) for terms and controls.

## Checks and limits

Use the [README checks](README.md#optional-browser-smoke-checks). The weather check uses synthetic model responses by default. Its live flag contacts Open-Meteo once per site and compares model age and rounded temperature with the displayed value. The camera check zooms out farther for the taller paintings to cross their edges.

Physical phones, Safari and sustained energy use remain unverified. Check startup time and memory before adding more full-size canvases. Run the existing long session plan on the target device before drawing battery-life conclusions.

### Local verification on 2026-12-26

- The Geoportal import checked all 97 localities and four anchors. The street refresh kept 8,832 local links. The 40 shoreline probes all matched.
- All 22 unit tests passed. TypeScript and both standalone builds succeeded. The original pilot passed its mocked browser smoke test.
- Headless Chrome opened all four sites from the overview and via direct links at 1440 by 900 and emulated 390 by 844. Offline navigation recorded zero external requests. Keyboard, wheel and simulated touch crossed from the square to the lake and back. Fifty marker drags and fifty marker pinches caused no accidental opening. Wheel anchor drift stayed below 0.68 CSS pixels.
- The weather checks passed mocked precipitation, lighting transforms, cache separation, errors and reconnection at both widths. A separate live run received four successful ICON responses. All four displayed temperatures matched the rounded model values.
- The first visual pass found empty margins around the new scenes on phones, a southern pin that appeared outside the map and a geographic scale over the picture. The new scenes extend to portrait, the pin is closer to its point and the illustration hides the scale. Overview controls and label bounds were checked at widths from 320 to 1440 CSS pixels.
