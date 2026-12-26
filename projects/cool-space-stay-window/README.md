# Cool rooms in Berlin

Can I stay in one public cool room for the whole afternoon, and is the wheelchair route documented all the way inside? This offline comparison covers eight Berlin listings. It helps you decide which venue to check before travelling.

**As of 12 December 2026, none of the eight qualifies from the bundled evidence alone.** The hours are dated and none of the listings establishes a wheelchair route from the entrance to a particular cool room. The time comparison remains useful for narrowing the list.

## Run locally

Open [index.html](index.html) directly in a modern browser with JavaScript enabled. Keep the adjacent files together. No server, install, build, keys or network connection is required. On macOS, from this directory, you can also run `open index.html`.

1. Set the visit date, arrival and departure in Berlin local time. The starting example is the next weekday, 14:00–17:00. Changes update the comparison immediately.
2. **Full time span** filters on hours alone, including dated references. Green bars show published or manually entered hours, stripes mark a conflict, and orange shows the stay. Read the text for exact minutes. A partial overlap, a one-minute gap or two different rooms cannot cover one stay.
3. Choose **Review**. Check the linked district overview, the venue and any posted exceptions. Ask whether the designated room is operating for that date, what happens at breaks, and whether the entrance and the entire route to the room are wheelchair accessible. Links require a connection only if you choose to open them.
4. Enter a source type, check date and one or two room opening periods. Mark each access question separately. Confirm date-specific conditions only with supporting evidence. **Apply check** updates that venue for that date. **My checks** also includes incomplete and expired checks. Review again to edit or clear one.

Only **Fits your checks** counts as a match. It describes the inputs you supplied. The app cannot authenticate a notice or confirm operation. It does not collect names, contact details, geolocation or health information. Checks are held in page memory, keyed by venue and visit date, and disappear on reload. No telemetry or automatic web requests.

## Examples to reproduce

| Berlin date and stay | Expected comparison |
| --- | --- |
| Mon 14 Dec 2026, 14:00–17:00 | Wassertor, Mark-Twain and Kaulsdorf span the interval in the dated timetable. Zero matches without your own checks. |
| Mon 12 Jul 2027, 14:00–17:00 | Wassertor’s summer-break rule ends its reference hours at 16:00. Departure at 16:00 fits the timetable, 16:01 does not. |
| Fri 25 Dec 2026, 14:00–17:00 | Wassertor has a closure. The documentation centre has a holiday rule. Ordinary hours are withheld where holiday hours are unknown. |
| Hypothetical opening periods 13:00–15:00 and 15:01–18:00 | A 14:00–17:00 stay fails. Changing the second opening to 15:00 removes the gap. An unknown indoor route still prevents a match. |

## Boundaries

- One civil day, minute precision, arrival before departure. Leaving exactly at closing is allowed. Overnight stays and elapsed-time adjustments during clock changes are outside scope.
- The [source register](sources.md) explains the selection, permissions and exceptions. The data provider’s 27 November 2026 update predates this review by more than seven days. The downloaded schedule is always a reference. A fresh download alone cannot confirm venue hours.
- Manual evidence must cover the selected date. Both today and the visit must fall within seven Berlin calendar days starting with the check day. Past visits, future check dates and expired checks never match. The device clock matters.
- Confirmed date-specific inputs may supply missing or conflicting general hours. Listed closures, Wassertor’s summer cutoff and negative or limited city access labels still block a match. Outside 2026–27 there is no built-in calendar or timetable. Check exceptions manually.
- No live heat warnings, seat availability, admission guarantees, temperatures, lift condition or accessibility audit. A wheelchair label does not specify dimensions, gradients or individual suitability. Recheck with the venue and district before travelling.

## Verification

Run the deterministic suite in this directory with Node.js. It needs no packages.

```sh
node --test
```

For the optional browser check, use an environment that already has Playwright and its Chromium binary available to Node. The browser check sets an offline context and a fixed test clock. It does not install dependencies.

```sh
node browser-check.cjs
```

Checks ran on 12 December 2026 on this Mac with Node 25.6.1 and Playwright 1.66.0 from the existing developer cache.

- All 30 Node tests passed, including 18 interval cases. Zero false inclusions in that matrix.
- Chromium 160.0.8195.19 opened the real local file offline at 1280×900 and 390×844. Both runs passed with 12 local file requests each including reload, zero external requests and zero page errors. The test exercised date and time changes, holiday and summer exceptions, filters, invalid input, a gap, missing route evidence, a hypothetical positive check, date isolation and reset on reload.
- Manual visual checks included a 320 px viewport. These were browser viewports on the Mac. Physical phones, Safari, Firefox, assistive technology, in-person routes and current room operation were not verified.

## Maintenance

During cooling season, budget about 30 minutes per week for the project maintainer to review these eight entries. Recheck the district and venue notices, especially before holidays. Compare WFS IDs **and** addresses, record the dates and source differences in [sources.md](sources.md), and update [venues.js](venues.js) and calendar exceptions in [compare.js](compare.js). Extend the calendar only from published dates. Preserve unknowns where evidence is missing. Rerun both checks and stop using any rule that produces a false inclusion. There is no scheduled updater.
