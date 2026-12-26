# Phase 5 | People and transport on the map

The four illustrated places share one camera and one playback control. A resident can follow people and vehicles, pause the scene to look around and return to the same part of Berlin. All traffic and pedestrian paths are illustrative. No transit feed, location permission or new network dependency is required.

## Approach

1. **Check the painting before adding vehicles.** The chosen C composition includes two stationary vehicles. The original pilot has different rails, stops and paving. The map keeps C, takes the vehicle silhouettes from the same artwork at load time and paints continuous track under the original positions. Trees on the plaza perimeter sit above traffic and the station opening clips the train. The original PNG and the standalone weather pilot remain intact.
2. **Fit each route to its own scene.** Share the walking poses and the car drawing with the pilot. Use local coordinates for all paths. At the lake keep the ferry moored and draw the sails and wakes separately. In the garden let visitors pass the basin as jets travel over it. On the airfield keep riders in two lanes and drive their wheels and pedals from distance. Streamers and the windsock respond to simulated gusts.
3. **Keep the places connected.** Follow the existing shoreline and street geometry. The two perspective views fade out along irregular edges. A narrow portrait view of the plaza opens on the station, tram and world clock. On a wide screen the viewer can see the tower as well.
4. **Separate moving objects from map redraws.** Each visible place has a transparent layer at its native resolution. Reuse its ground transform for every pan and zoom. A shared animation loop targets 24 frames per second for the active place and precipitation. Zoomed-out places retain their last poses. Offscreen layers release their backing stores. A hidden tab suspends the loop. The play button controls motion independently of the weather data and clock.

## Maintenance

- When changing a painting, check vehicle cutouts, track paths, shadows, lamps and pedestrian clearance together. The rooftop masks and station geometry belong to this particular composition.
- Edit the navigation and portrait framing in `src/explore/main.ts`. Check the initial view, detail button, direct links and Back at each size.
- After `npm run build`, run the [browser suite](README.md#optional-browser-smoke-checks). Use `node tools/check/life.cjs` for traffic and pause behavior and `node tools/check/seams.cjs --stress` for repeated camera crossings. Inspect the vehicle corridors with both trains present and absent. The yellow café parasols outside the rails can otherwise be mistaken for vehicles in a pixel count.
- Existing geographic data and attribution are unchanged. See [map sources](tools/map/CONTEXT.md) and [weather sources](PHASE-4.md).

## Verification

The local checks use Chrome on macOS, with phone-sized views and simulated touch. The animation test steps one 18-second tram cycle and samples each rail corridor every half second. It also checks selected pedestrian exclusions at the fountain, office and world clock. Motion, rain, pause, reduced motion and simulated tab visibility are checked at 1440 × 900 and 390 × 844. These checks cover selected locations and times. They cannot establish clearance everywhere or smooth playback on every device.

Physical phones, Safari and sustained energy use still need separate testing. The perspective scenes are illustrations and should not be used for navigation.

Local results on 2026-12-26

- All 22 unit tests, TypeScript, both standalone builds and the pilot smoke check passed. The pilot HTML matched the previous build byte for byte.
- Chrome passed the animation check at both sizes for all four sites. The empty rail corridors had zero sampled vehicle-yellow pixels. The sampled pedestrian positions cleared the selected obstacles.
- All 80 zoom round trips at 1280 × 720 and emulated 390 × 844 completed with both layers present. The maximum measured anchor drift was below 0.008 CSS pixels. The shoreline check matched all 40 probes. Fifty drags and fifty simulated pinches on markers caused no accidental opening.
- Mock weather, cache separation, connection loss and recovery passed. A separate live run received four successful model responses and matched the four displayed temperatures after rounding.
