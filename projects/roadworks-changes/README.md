# What changed in my roadworks notice?

A resident who remembers an end date for Salvador-Allende-Straße can check what the district announced next, see the original, and decide where to look before travelling. This is a replay of selected public records as of **1 December 2026**, not a road status or routing service.

## Open and try

Open [index.html](index.html) directly in a modern browser, or enter from the [pilot comparison](../../pilots.html). Keep the checkout together. No server, install, account or network is needed for the comparison. The source links need internet. German and Korean are available.

1. Choose **Salvador-Allende-Straße**. Compare **1 October**, **6 November** and **Quellenstand / 마지막 확인일**. Check the publication date and type, not just the large forecast date.
2. At the final snapshot, compare three different records: the later district notice, the district overview and the VIZ traffic record. Open each source to see what its date describes.
3. Switch to **Dörpfeldstraße / Ottomar-Geschke-Straße**. Can you tell which date covers just one section? Try a date before the notices: an empty timeline is not a reopening.

## Sources, upkeep and limits

The [source notes](sources.md) give the official URLs, access date, feed attribution, field selection and evidence for each case. Only dated district notices enter the history. The overview and traffic record are separate observations, visible only from the snapshot date. A future selection cannot add an observation or confirm completion.

This is a fixed, manually curated example, not a subscription. If adopted, the project maintainer should check the district twice a week, match road **and endpoints**, and add each dated notice rather than overwriting history. Record table/feed observations separately with a timestamp and attribution. A matching street name, changed feed timestamp or vanished record alone is not evidence of delay or reopening. No multi-day feed change or on-site reopening was verified.

## Verify and decide

From the repository root run `node --test projects/roadworks-changes/test.cjs`; see [browser checks](../../pilot-assets/README.md) for the UI. The test cases distinguish correction from schedule change, compare project and segment, and stop at the snapshot.

**Candidate to test first, not yet validated with residents.** Compare this page with the official documents: “Which date was corrected?” and “What is the later estimate, and is reopening confirmed?” Proposed next gate: with three consenting residents, at least two answer both correctly, median combined time is at least 30% shorter than the official route, and nobody mistakes a forecast for an actual reopening. Alternate which version is tried first. If it does not help, keep links instead of launching a tracker.
