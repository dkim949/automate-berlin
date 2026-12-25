# Berlin Now pilot implementation plan

## Target

Create one view that rewards a glance from a second monitor while working. The desktop pilot runs locally and reads one public weather feed. A consistent projection, legible pedestrians, useful weather and natural light matter more than simulating every street in Berlin.

## Work sequence

| Stage | Outputs | Acceptance check |
|---|---|---|
| 1. Station study | Clean background, diagonal rail, three walkers, one tram, pole occlusion | No stationary copies of moving sprites. A pedestrian passes behind a pole. Check Z at 16:9. |
| 2. Plaza | Shared environment, layered characters and shadows, S-Bahn, cars, water, daily density curve | At 14:32 the square is active. At night the square is quieter. Check different window widths. |
| 3. Atmosphere | Sunset lighting, windows and lamps, cloud tint, rain and wet paving, snowfall | Cycle through all five previews. Landmarks remain aligned during a transition. |
| 4. Local data | DWD ICON, timezone-aware clock, latest-only storage, timestamp and offline states | Use fixture tests for DST, stale results, timer cadence and network recovery. Check live access separately. |
| 5. Packaging | Local standalone HTML, project with tests, runtime notices | Open by file URL and check controls, no uncaught errors, then test on target hardware. |

## Assumptions and boundaries

The clock's visible rolling band is a stylized 24-hour indicator based on Berlin local time. It does not model every city on the physical sculpture. A single shared background keeps buildings aligned. Moving people and vehicles are redrawn in code and are not exact crops of concept characters. The nighttime lighting and precipitation are procedural. The proposal's umbrella animations, persistent accumulation, detailed forecast, real tram observations, pannable map, mobile gestures, event ticker and sidebar are deferred.

## Hardware acceptance still required

On the target Mac, keep the desktop browser open for a workday. Compare normal and rain rendering at native monitor resolution. Inspect frame pacing, energy usage and memory in the browser tools and Activity Monitor. Record the start, 10-minute, one-hour and eight-hour values. Interrupt networking, reconnect, sleep and wake the computer, and switch tabs. Check clock recovery and single-item weather storage. Verify the small plaza details at the normal viewing distance. The frame limit is 30 fps. A simulated eight-hour weather timer test does not certify eight hours of actual rendering.
