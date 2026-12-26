# Can I comment on plan 11-191 on this date?

A comparison-only tool for a resident checking a published participation period in Alt-Hohenschönhausen. It covers **one plan and one announcement**, with sources checked on **1 December 2026**. It is not a consultation portal.

## Open and try

Open [index.html](index.html) from the local checkout or the third entry in the [pilot comparison](../../pilots.html). No install, server, login or internet is needed to compare dates. Switch between German and Korean in the header.

Choose **Letzter Tag / 마감 당일**, then **Folgetag / 다음 날**. The first is inside the published period; the second is after it. The page links to the district notice and the official DiPlanBeteiligung procedure. This tool cannot accept a comment or file; no opinion is collected or sent. The official portal requires internet and has its own rules.

## Sources, upkeep and limits

The [source notes](sources.md) identify the district notice, its inclusive range, its publication date and the official procedure. The comparison uses Berlin calendar dates, not the system clock. It does not infer a closing hour, an extension, acceptance of a particular submission, or current portal availability. The district announcement explains other ways to participate.

This example does not roll forward. If kept, a maintainer should check for an explicitly revised notice for **the same plan and phase**, retain the old and new dates separately, and check the official destination. Do not ingest residents’ comments, email addresses, plan drawings or attachments.

## Verify and decide

From the root run `node --test projects/participation-window/test.cjs`; see [browser checks](../../pilot-assets/README.md) for the official link and absence of a submission form. Try 25 November (unpublished), 29 November (before), 30 November (first day), 30 December (last day), 31 December (after), and an empty date. **Keep as a comparator unless it beats linking directly to the notice.** Resident usefulness and successful submission have not been tested.
