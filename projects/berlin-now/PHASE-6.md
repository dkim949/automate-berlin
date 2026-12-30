# Phase 6. Districts, scenes and public notices

## Resident task

Before leaving home, find a district, check which locality a restriction affects, and open the original announcement. Leave the illustrated view running between checks. A scene represents its district. A release only has the geographic precision of the publishing authority.

## Design decisions and acceptance checks

| Step | Decision | Check |
| --- | --- | --- |
| Extend coverage | Keep Berlin's districts and localities on one projected map. | Hit each of the 97 localities and confirm its parent district. |
| Show the scope | Paint the whole district on hover and retain its name and outline next to its scene. | The card, boundary, inset, menu, weather label and news filter agree. |
| Provide outside context | Render Brandenburg in neutral greys with sparse municipal names. | Hover and taps outside Berlin do not highlight, navigate or open reports. |
| Support a second monitor | Add a quiet scene view with a Berlin clock, keyboard navigation and a pause control. | Warnings remain accessible. Hidden tabs stop animation. |
| Separate live and offline behavior | Keep a standalone HTML file and an optional loopback reader for four public feeds and local translation. | The standalone page opens with no network requests. Failures are isolated per source. |
| Check source scope and freshness | Preserve original links, dates and explicit district information. | Mixed active and future alerts, partial results, failed refreshes, expiry, retraction and recovery have separate tests. |

### Why a district inset

A landmark can identify a place visually but covers only a tiny part of its district. A point shortcut would make the scope ambiguous, especially when an official notice has no precise location. The whole district is the pointer target. Card thumbnails and illustrations use the district title. Zooming into a locality uses the same rings as the inset. A district and a locality with the same name have different codes and links. Useful changes to this rule would require an explicit point-level use case with reliable source coordinates.

### Connect the map and the reports

Green numbers count distinct currently available local notices per district. A restriction spanning two localities in a district contributes once there. Counts exclude citywide warnings, city agencies and releases lacking a single district. The district heading and the code on the inset stay in sync. Hover or focus a district for a headline. On a locality map, keep the parent district's announcements separate from road restrictions. Show the German street name and the type of restriction on the actual line when the source includes one.

The map reserves room for area names and controls. It tries up to four road labels on a large screen, two on a phone and one on a short landscape screen. A label needs a visible sample of the line inside the selected boundary. The full list remains available even when a label cannot fit. Only a selected traffic notice can show its supplied warning point. District releases never get a guessed street location.

At the street scale, neighbouring landmarks used to look like small opaque postcards. An illustration now appears in its district scene, or as the camera moves very close to the artwork and enters its bounds. A feathered mask covers exposed edges. Ordinary locality framing stays below that transition.

## Illustrations

The existing Alexanderplatz picture is retained. Eleven new 1,672 by 941 pixel illustrations use the original Alexanderplatz study as the visual reference. The artwork is generated and stylized. Isometric layouts, heights and background buildings are approximate. Roads in the geographic layer follow the [city data](tools/map/CONTEXT.md). The inset and selection use [administrative geometry](tools/map/README.md).

The station, pier, palace and airfield anchors come from [Phase 2](PHASE-2.md) and [Phase 4](PHASE-4.md). The following reference pages were checked for location cues on 2026-12-29. No source photography is included.

| District | Representative view |
| --- | --- |
| Mitte | Alexanderplatz |
| Friedrichshain-Kreuzberg | [Oberbaumbrücke](https://de.wikipedia.org/wiki/Oberbaumbr%C3%BCcke) |
| Pankow | [Kulturbrauerei](https://de.wikipedia.org/wiki/Kulturbrauerei) |
| Charlottenburg-Wilmersdorf | Schloss Charlottenburg |
| Spandau | [Zitadelle Spandau](https://de.wikipedia.org/wiki/Zitadelle_Spandau) |
| Steglitz-Zehlendorf | [Botanical garden](https://de.wikipedia.org/wiki/Botanischer_Garten_Berlin) |
| Tempelhof-Schöneberg | Tempelhofer Feld |
| Neukölln | [Britzer Mühle](https://de.wikipedia.org/wiki/Britzer_M%C3%BChle) |
| Treptow-Köpenick | [Schloss Köpenick](https://de.wikipedia.org/wiki/Schloss_K%C3%B6penick) |
| Marzahn-Hellersdorf | [Gärten der Welt](https://de.wikipedia.org/wiki/G%C3%A4rten_der_Welt) |
| Lichtenberg | [Schloss Friedrichsfelde](https://de.wikipedia.org/wiki/Schloss_Friedrichsfelde) |
| Reinickendorf | Tegeler See |

Pedestrians, cyclists, road vehicles, rail and boats are simulations. Their paths, density and timing convey atmosphere. The app does not track actual people, vehicles or departures. The 97 localities have selectable boundaries and scoped notices. They share the 12 district scenes.

### Weather rendering

Each illustration has a small set of roof, ledge, ground, water and puddle shapes in the coordinates of the original painting. The snow pass combines exposed surfaces, foliage brightness and a fixed grain pattern. Early patches give way to a thicker second layer. The most recent three pairs of half-resolution snow masks are cached. Reflections use strips of the building or sky above each puddle. Wavelets stay in one place for their lifetime. The river overlay clips boats at the quay without erasing water on the pavement.

Cloud shadows drift on two scales. Fog is strongest towards the far edge. The direction of origin and gust speeds control precipitation, leaves, a windsock and a flag. Sustained wind at 35 km/h or gusts at 55 km/h enable additional motion. These are visual thresholds. Warnings come only from DWD. Storm previews avoid flashing lights. Model precipitation limits the amount that accumulates. The time and depth of the simulation have no physical units.

The active cast runs at up to 24 frames per second. Rain streaks can advance at up to 60. The map geometry is redrawn on camera movement, independently of the weather clock. Reduced motion starts paused with a representative scene. Hidden tabs stop the animation. In auto mode, a district change retains the current day's Berlin daylight window until a new reading arrives. An approximate local clock fallback applies if no window is available.

## Public data and limitations

Checked 2026-12-29 and 2026-12-30 in Berlin. Times in the interface use Europe/Berlin.

- [Open-Meteo DWD ICON](https://open-meteo.com/en/docs/dwd-api) supplies modeled conditions at one representative coordinate per selected area and a short hourly outlook. The browser sends the requested public coordinate, never a device location. The default live overview uses central Berlin. The browser can store the latest reading per coordinate key. Refresh is every 15 minutes while visible. Failed or stale results remove temperature and precipitation. The model service has [non-commercial terms](https://open-meteo.com/en/terms) and [CC BY 4.0 attribution](https://creativecommons.org/licenses/by/4.0/). Recheck terms before changing distribution.
- [Deutscher Wetterdienst warnings](https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json) are read as data. The [warning-cell table](https://www.dwd.de/DE/leistungen/opendata/help/warnungen/cap_warncellids_csv.csv?__blob=publicationFile) identifies Berlin as `111000000`. The app extracts that cell, converts timestamps, shows original warning text and distinguishes active, scheduled and advance information. Active warnings take precedence. Check the [official warning service](https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html) for current instructions. Attribution to DWD under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Polizei Berlin](https://www.berlin.de/polizei/polizeimeldungen/) supplies the release time, title, source link and any explicit district in the public index. Police release time can differ from incident time. A release with an unknown or multi-district location stays in the city list. Only an explicit Berlin-wide classification appears under every district. No incident address is inferred from the title. No article bodies or personal profiles are collected. A small local list of German headline terms adds localized topic labels where a match is available. These labels preserve the original title and are independent of area assignment. See the [publisher's terms](https://www.berlin.de/polizei/allgemeine-seiten/artikel.40141.php).
- [Berlin Presseportal](https://www.berlin.de/presse/hilfe/) supplies its [latest RSS entries](https://www.berlin.de/presse/pressemitteilungen/index/feed?searchtext=). Duplicate police releases are omitted. A district office identifies the issuing district. A city agency remains labeled as the issuing body without implying any local incident.
- Both public release lists are limited to items in the latest index published within 72 hours. The sampled press feed had ten entries before filtering. The window does not guarantee a complete 72-hour history. The reader retains only selected metadata in memory, links each title to the publisher, and reports skipped entries. Review reuse rights before any archive, redistribution of source content or hosted publication.
- [Digitale Plattform Stadtverkehr Berlin / Baustellen, Sperrungen und sonstige Störungen von besonderem verkehrlichem Interesse](https://daten.berlin.de/datensaetze/baustellen-sperrungen-und-sonstige-storungen-von-besonderem-verkehrlichem-interesse) supplies the [editorial VIZ feed](https://api.viz.berlin.de/daten/baustellen_sperrungen_viz.json), [DL-DE BY 2.0](https://www.govdata.de/dl-de/by-2-0). Labels and time formats are adapted. The map projects the point and available road lines and clips the overlay to Berlin. It samples lines at about 30 metre intervals to associate intersected localities. Very short crossings can be missed. The list includes current notices and notices starting in the next 24 hours. An absent end remains open. Ambiguous autumn times use their earlier occurrence. Nonexistent spring times are rejected.

### Translation

English is the default, followed by German and Korean. UI labels, known warnings, standard traffic phrases and section descriptions are localized directly. The shared place-name file supplies the Korean map labels and hints to the translator. It does not assign items to regions. The German view skips translation. The other views keep the original and publisher link. The German warning text is expanded by default.

Traffic descriptions use complete, anchored German phrases. An evaluation of the local translation model found that it could preserve the digits in an overnight closure but change the weekdays. Only restrictions with fully recognized conditions are translated. The road feed is excluded from generative translation. Unknown or partially recognized restrictions stay in German with an explicit label. All 161 descriptions in the development VIZ snapshot on 2026-12-29 matched the templates in English and Korean. This measures template coverage on that sample. Future wording, exceptions and other feeds need separate checks.

The browser observes which titles and details are visible and groups up to four fields per request. A language switch cancels in-flight client requests. A late reply cannot overwrite the new language. The standalone file can use a translation pack already available in the browser. It never initiates a model download.

In the local edition, each index is fetched once for all languages. Only IDs of published strings and the target language are posted to the loopback reader. IDs cover the whole field and the model revision. Every change to a string produces a different ID even if the publisher reuses a URL. The server limits a request to six IDs, accepts only the current catalog and does not provide free-form translation. If the worker is busy, the browser retries twice with increasing delays for fields still near the viewport. A bounded memory cache holds up to 512 field and language pairs. Withdrawn or replaced fields are removed on refresh. No history of articles is written to disk.

The reader handles common elliptical headlines with whole-sentence rules. Other fields use the optional [Hy-MT2 1.8B model](https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF) ([license](https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF/blob/main/LICENSE.txt)) via [llama-cpp-python](https://github.com/abetlen/llama-cpp-python). The installer pins the model revision and checks the file digest. The app loads it on demand, with one inference worker for all tabs. The installer uses the user cache directory under `BerlinNow/translation-v2`. Runtime translation sends no text to a third party. Checks for changed numbers, lost street names, missing negation and uncertainty can reject translations. They cannot establish semantic accuracy. Check the original before acting on instructions.

### Refresh behavior

The local server binds to 127.0.0.1. It serves the map, four fixed public sources and a same-origin translation endpoint. There is no background job. Cached public metadata lasts up to five minutes. The standalone file requests DWD and VIZ directly when enabled. DWD polls every five minutes and other notices every ten minutes while visible. Failed refreshes retry after two minutes. Recent results can remain with a failure label for less than 15 minutes since the last successful check. DWD additionally requires a source generation time under 20 minutes old. VIZ requires a Last-Modified header under 24 hours old. These thresholds are application choices. They are not publisher guarantees.

If a provider changes its schema or licensing, recheck the original public source and update the reader, fixtures and attribution together. Do not silently substitute synthetic data on failure. The [map import instructions](tools/map/README.md) describe separate manual snapshot updates.

## Verification

The local build and 43 TypeScript tests passed. Sixteen Python tests covered metadata handling, malformed or partial indexes, translation, cache expiry, error recovery and loopback routing. The automated checks use synthetic release text and times or request the public providers explicitly. They do not store live releases in the repository.

Chrome checks opened all 97 localities on desktop and a 390 by 844 emulated phone. The 12 district entries also passed at four additional sizes. The framing check compared every selected boundary with visible controls at ten viewport sizes, 1,090 combinations. Separate checks cover 50 drags and 50 pinches, wheel position, browser history, switching illustrations, motion interruption and reduced motion.

A local browser check on 2026-12-30 at about 01:38 in Berlin received a model reading and six hourly entries. DWD, VIZ, police and city endpoints all returned HTTP 200. No Berlin warning was in the live sample. Active, scheduled, advance and stale warnings were exercised with fixtures. The standalone file reached the model and both directly accessible feeds after opt-in and indicated that the two Berlin.de lists needed the local edition.

The context checks switch between all three languages on desktop and two phone sizes. They interrupt translation, retry a busy local worker, change and withdraw a title, open road callouts, check scope and verify that artwork is hidden on street maps. The effects check steps the real animations in all 12 scenes and compares pixels on roofs and in puddles before and after accumulation. It also checks moving cloud banks, wind, snow on foreground trees, pause and map redraws.

For browser checks after the build, install the separate check dependencies and set `CHROMIUM_PATH` to an installed Chrome executable.

```sh
npm ci --prefix tools/check
node tools/check/regions.cjs --all
node tools/check/framing.cjs
node tools/check/bulletin.cjs
node tools/check/context.cjs
node tools/check/map-weather.cjs
node tools/check/effects.cjs
node tools/check/life.cjs
node tools/check/continuous.cjs --stress
```

Physical phone, Safari, sustained battery use and long-running upstream reliability remain unverified. This edition is intended for local use.
