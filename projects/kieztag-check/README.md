# Can this item go to the next Kieztag?

For Lichtenberg residents deciding whether to carry something to a neighbourhood collection point. This pilot covers **one notice, three announced sessions**, not all Berlin disposal services. Source snapshot: **1 December 2026**.

## Open and try

Open [index.html](index.html) directly from the checkout, or choose the second entry in the [pilot comparison](../../pilots.html). German and Korean; no account, server or installation. Only opening an official source needs the internet.

- At the sample time, choose a **mattress**: read the next advertised location and time, then follow the BSR link to recheck before travelling.
- Choose **paint** or **other**. An explicit exclusion and an item not named in the notice get different answers. Neither result recommends a visit; both offer the BSR disposal guide.
- Set the example time to **2 December at 17:59**, then **18:00**, Berlin time. The second choice advances to the following published session. After the last session the pilot reports no later date *in this notice*, not cancellation.

## Sources, upkeep and limits

The [source notes](sources.md) tie each date, place and item group to a district notice, and distinguish disagreements in the separate BSR list. No postcode is guessed, no route is generated, and no booking or live confirmation is offered. The time selector follows the announcement, never the device clock.

The sample is manual. If adopted, check the district notice and BSR list before adding a session. Match the date and street, transcribe the complete house-number range, record the check date, and surface conflicts. A missing listing is not a cancellation; use an explicit correction or cancellation from the issuer. Do not copy articles, photos or the wider BSR directory.

## Verify and decide

From the root run `node --test projects/kieztag-check/test.cjs`; see [browser checks](../../pilot-assets/README.md) for all options and addresses. Compare the same mattress, paint and unlisted-item questions with the original notice. If the pilot would send someone with an excluded or unverified item, or the official page is just as easy, do not expand it.
