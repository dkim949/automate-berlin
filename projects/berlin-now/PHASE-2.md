# Phase 2 | Explore Berlin

**Status** The 0.2.0 local prototype is implemented in `explore.html`. The original weather pilot remains in `index.html`. This document preserves the design decisions and acceptance plan.

The [map importer](tools/map/README.md) validates all 97 localities and both anchors. The interactive atlas uses the verified, simplified data. Tegel has a provisional, hand-composed pixel scene of the lake landing. The waterfront composition is ready for review before final illustration. Desktop and emulated mobile Chrome checks passed with the network disabled. No public deployment has been made.

## What should a resident be able to do?

Open a recognizable map of Berlin, see which places can be explored, choose Alexanderplatz or Tegel, then return to the same map position. A gray neighborhood means its scene has not been built. It says nothing about local activity, service availability, or safety.

The milestone is a static city overview with two destinations. Each destination opens one illustrated still. The existing animated weather pilot remains available separately. The overview and its two scenes start no weather polling, traffic simulation, event ingestion, geolocation requests, or background collection. The milestone also excludes routing, building-level city coverage, live tiles, a backend, and deployment.

## Three views

1. **Berlin.** Start north-up, fit the city boundary to the viewport and keep the whole outline visible at first load. Draw the remaining city in muted slate with fine locality lines. Keep context readable. Use a short legend, “색상은 둘러볼 수 있는 곳, 회색은 준비 중인 곳입니다.” Keyboard and touch users can also use a two-item place list. Do not rely on color alone.
2. **Alexanderplatz.** Place a gold highlight at the square with its name and a small landmark illustration. Reuse the pilot's static day artwork and its station crop. Do not color all of Mitte or treat the illustration as georeferenced.
3. **Tegel.** Highlight a small area within Tegel. Proposed first view: the Greenwichpromenade on Tegeler See, with a jetty, lakeshore and tree line. Confirm the composition in a still before making production artwork. The district of Reinickendorf, the former airport and the whole locality are outside the illustrated footprint.

Each highlight has a text label, an outline and a visible focus ring. Enlarge the hit target on small screens without enlarging geographic coverage. The map can pan and zoom within bounds, with a reset-to-fit control. A quiet selection transition connects the chosen point to its illustration. Both scenes show the selected name and a small locator on the Berlin outline. Back, Escape, or the locator restores the previous map view and keyboard focus. Honor reduced motion.

## Approach

Use one compact, preprocessed vector asset for the outline and locality boundaries. An SVG with a shared viewBox and ordinary HTML controls is enough for the first prototype. Keep PixiJS for the existing animation. Compare alternative renderers only if measured map interaction or asset size warrants it. Keep the two scenes behind separate entry points so selecting a still does not import the pilot's weather or animation startup.

A small registry within this project stores a stable scene ID, display name, geographic anchor, illustrative coverage, image, accessible description and availability. Use longitude then latitude for inputs. Project all geometry and anchors together to a metric plane, invert the vertical axis once for display, and derive both the markers and locator from the same transform. Map coordinates and artwork pixels belong to different coordinate systems.

| Scene | Anchor in degrees (longitude, latitude) | Extent |
| --- | --- | --- |
| Alexanderplatz | 13.4132, 52.5219 | Existing project reference point in Mitte |
| Tegel | 13.2733066, 52.5864839 | Proposed pier reference inside Tegel |

## Delivery sequence

| Increment | Build | Acceptance check |
| --- | --- | --- |
| 1. Boundary snapshot | Import the official polygons manually, validate coordinates, project to EPSG:25833, simplify shared edges together, and export a versioned outline and localities. Keep the source URLs, dates, transform and checks with the asset. | Exactly one city outline. Investigate changes from the initial 97 localities. Both anchors are contained in the expected locality. No visible seams or clipped islands. |
| 2. Gray map | Fit the whole city, draw the availability legend and add exactly two labeled controls. Prototype desktop and portrait layouts before detailed art. | At 1440 × 900 and 390 × 844 both destinations are reachable by pointer, keyboard and touch. Gray areas never open an empty screen. |
| 3. Navigation | Add constrained pan, zoom, reset, two local stills, a locator and return navigation. Test with placeholder art for Tegel first. | A Berlin → Alexanderplatz → Berlin → Tegel → Berlin round trip restores scale, center and focus. Direct links and browser Back work. |
| 4. Tegel art and polish | Review one proposed waterfront composition at the same projection, scale and palette as the square. Replace the placeholder after approval. | Both places are recognizable without labels. Their highlighted extents and actual content agree. |
| 5. Release check | Package locally, run offline and check the existing pilot separately. | Network tracing shows zero external requests on the new static route. Screenshots cover both aspect ratios, both scenes, reduced motion and return navigation. Existing pilot tests still pass. |

The first readability pass aligned the card and marker highlights and corrected the lettering. Review the two-place flow and the proposed Tegel waterfront before investing in more scenes.

## Source checks

Checked 2026-12-25. The two Berlin WFS 2.0 GetFeature requests returned GeoJSON MultiPolygons in EPSG:4326. The services advertise EPSG:25833 as their default. The project should refresh a reviewed snapshot deliberately, never depend on live boundary downloads at startup. Recheck licensing and coordinate order on each import.

- [Berlin Open Data, ALKIS Landesgrenze](https://daten.berlin.de/datensaetze/alkis-berlin-landesgrenze-wfs-07b1347b) and [one-feature download](https://gdi.berlin.de/services/wfs/alkis_land?service=WFS&version=2.0.0&request=GetFeature&typeNames=alkis_land:landesgrenze&outputFormat=application/json&srsName=EPSG:4326).
- [Berlin Open Data, ALKIS Ortsteile](https://daten.berlin.de/datensaetze/alkis-berlin-ortsteile-wfs-61bd3084) and [97-feature download](https://gdi.berlin.de/services/wfs/alkis_ortsteile?service=WFS&version=2.0.0&request=GetFeature&typeNames=alkis_ortsteile:ortsteile&outputFormat=application/json&srsName=EPSG:4326). The checked Tegel feature has the code `110000121202`. Use the original polygons for containment tests.
- Both catalogs list [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). Retain descriptive credit to Geoportal Berlin and document simplification.
- [Mitte streets and squares](https://www.berlin.de/ba-mitte/ueber-den-bezirk/sehenswertes/strassen-und-plaetze/), [Tegel locality](https://www.berlin.de/ba-reinickendorf/ueber-den-bezirk/ortsteile/tegel/) and [Greenwichpromenade pier](https://www.berlin.de/en/tourism/rivercruises-boattrips/piers/2497229-3921847-pier-greenwichpromenade-at-tegeler-see.en.html) inform location choices. No third-party photos or map tiles are included.
