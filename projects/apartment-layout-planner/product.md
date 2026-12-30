# Product review for the Apartment Layout Planner

## Who would use this

A renter has a tape measure, a floor plan from a listing or a few dimensions from a viewing. Before keeping a sofa, buying a used wardrobe or taking a room in a shared flat, they need to know where a piece could go and what it would block.

**Recommendation** — Continue as a free, occasional planning tool for movers. Make a single furniture decision the entry point. Keep the whole apartment, reference photos, saved alternatives and 3D views available for people who want to go further. Demand for a dedicated paid product and frequent repeat use remain untested.

| Situation | First useful answer | Next action |
| --- | --- | --- |
| Viewing an empty room with a phone | Which way does the sofa fit, and by how many cm? | Enter the door, then check a second item. |
| Buying a wardrobe for a furnished room | Can I open it, and can I still walk through? | Set front space and a route. Preview one piece at a time. |
| Changing a shared flat with fixed furniture | What can I move without disturbing my flatmate’s things? | Lock existing pieces, move one, compare saved layouts. |
| Waiting for a usable plan | How does a typical arrangement work? | Try a labelled example. Replace example sizes with real measurements. |
| Preparing a renovation or validating building rules | The model cannot certify either task. | Verify on site and take measurements to a qualified professional. |

## Evidence and uncertainty

Reviewed on 2026-12-30. These sources identify situations worth testing. No new external assets, user comments or third-party catalogues ship with the editor.

- **Local occasions.** Berlin registered 311,951 moves within the city and 192,599 arrivals from outside in 2025. These are person movements. They cannot establish household counts, unique users or conversion. [Amt für Statistik Berlin-Brandenburg, Berlin 2025 movement report, table 1](https://download.statistik-berlin-brandenburg.de/d0a2d8933a46d60d/894eb34861c2/SB_A02-11-00_2025j01_BE.pdf#page=4), [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/).
- **Room scale.** Rented homes in Berlin averaged 68.2 m² in the 2022 survey. That supports testing modest rooms and multi-room plans. It does not identify a most common floor plan. [Berlin housing microcensus](https://www.statistik-berlin-brandenburg.de/f-i-2-4j/).
- **Requests in context.** Residents describe the effort of resizing two or three existing pieces and the frustration of edits moving other parts of a plan. The posts are self-selected anecdotes. [Fitting personal furniture](https://www.reddit.com/r/wohnen/comments/1uoaz0r), [planning before a move](https://www.reddit.com/r/wohnen/comments/1p6cb8h).
- **Established category.** Floor Plan Creator lists over 10 million Android downloads globally. That total includes many uses and regions. IKEA offers measured rooms and examples. Floorplanner already offers free 2D and 3D design with an account. [Google Play listing](https://play.google.com/store/apps/details?hl=en&id=pl.planmieszkania.android), [IKEA Germany planning services](https://www.ikea.com/de/de/customer-service/knowledge/articles/2268f94a-f5d4-4f1a-9777-59e7891bd6bc.html), [Floorplanner Basic](https://floorplanner.com/basic).

The reason to try this particular tool is a short, private check using measurements from any brand. Its advantage depends on how quickly a first-time user can reach a trustworthy decision. Large catalogues, detailed rendering and unattended whole-home layouts are lower priorities at this stage.

## Experience and safeguards

1. Start without a sign-in or upload. Accept a typed measurement or a pasted product size. Keep the example status visible and name units on the inputs.
2. Show what fits, what misses, and the shortfall. Treat the item footprint, its requested front space, the ceiling and the chosen walking route separately. Never infer delivery access from a footprint.
3. Put decisions on the drawing. A blocked door leads to its obstruction. Sliding distances help users move a piece by hand. Position suggestions stay in preview until applied, with an undo step.
4. Keep models editable. Recover a previous layout, export a file without images, and keep photos in memory unless the user specifically includes them in a JSON backup.

## How to decide whether to expand

Run a moderated pilot with six people planning a move or a purchase, including German speakers, people navigating in a second language, and phone and laptop users. Use the same synthetic tasks. Observe where they hesitate without requesting home photos or saving their layouts. No participants have been tested yet.

| Task | Expected observation |
| --- | --- |
| Fit a 210 × 92 × 83 cm sofa into a 180 × 240 × 255 cm room with 60 cm in front | User chooses 90°, explains the 30 cm shortfall at 0° and the extra 28 cm in front. |
| Change the requested front space to 89 cm | User distinguishes the 1 cm shortfall from the sofa footprint. |
| Start a 320 × 260 cm room with the same sofa at 0°. Add a 90 cm door on the top edge at 50 cm | User sees the obstruction, tries one alternative, checks the door and can undo the move. |
| Save a version and return to it | User identifies what will persist and how to keep optional images private. |

A proposed first gate is five of six completing the first task unaided within 90 seconds, with no one mistaking a fit for verified delivery access. Ask which real decision they would use this for, what tool they use now and what would make them switch. Pilot timing measures usability only. Assess demand separately by asking whether participants voluntarily bring the tool to a subsequent real decision. If the task fails, simplify entry or results first. If it succeeds and several people want to compare whole arrangements, generate a small number of alternatives using the same evaluator, preserving user locks and showing trade-offs. Keep any distribution or recruitment a separate decision.

Revisit public references when updating the examples. Recheck the movement report annually and verify product features at the next review. The planner has no runtime dependence on these sites.
