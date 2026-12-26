# VHS shift conflicts · AB01

Before enrolling, which class overlaps my work rota first? Use the date and overlap to decide whether to ask for a shift swap or check another course. This German-language pilot compares **one selected course** against individual shifts in Berlin time.

## Run offline

Open [index.html](index.html) directly in a modern browser with JavaScript enabled. Keep `index.html`, `style.css`, `check.js` and `app.js` together. The address should start with `file://`. No installation, local server, account, calendar access or network connection is needed.

1. **Beispiel** starts with three fictional shifts against one real, dated course listing. Expand **Kurstermine** to inspect the dates and overlaps.
2. Select **Mein Plan** for a separate, blank rota. Enter the start date and both times for each shift. Check **+1** only if it ends the next day. Use **Schicht hinzufügen** for another shift. The result changes as you type.
3. Before deciding, open **Bei der VHS prüfen** when online. For a changed schedule or another course, choose **Eigene Termine einfügen**. Paste only the meeting lines, one per line. Count the meetings separately on the current listing and enter the total under **Anzahl laut Kursseite**. Leave it empty if unsure. For example, both formats below are accepted.

```text
Mo, 25.01.2027, 08:30 - 12:35
2027-01-26 08:30-12:35
```

**Erster Konflikt** shows the earliest overlapping interval. Hatching marks the same minutes on both bars. **Keine Überschneidung** applies only to the listed sessions and shifts entered. **Ergebnis unklar** means the comparison is incomplete or dated. A visible hit can still help, but an earlier one may be missing. Check the original list before acting.

The app keeps entries in the open page only. It submits nothing and writes no browser storage. External links are optional and contain no entered values. Use only dates and times, without names or employer information.

## Sources and scope

Checked **2026-12-12**, Berlin date.

- **Discovery and reuse** — [Berlin Open Data](https://daten.berlin.de/datensaetze/kurse) and its [registry record](https://datenregister.berlin.de/api/3/action/package_show?id=kurse) identify *Kurse der Berliner Volkshochschulen*, **Servicezentrum der Berliner Volkshochschulen**, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The record supplied the attribution, licence version and JSON resource. Provider date 2026-12-08, registry metadata modified 2026-12-10. No refresh guarantee.
- **Course input** — [VHS Kurse.json](https://vhsit.berlin.de/VHSKURSE/OpenData/Kurse.json), HTTP 206 for bytes 0–16000 after redirect. The first complete record was `guid=731337`, Spandau **Sp4.236.W8**, *Deutsch Alphabetisierung Modul W8*. Extracted course identifiers, title, district and the explicit date/start/end triples from `ortetermine.termin`. Reformatted the times and dates for local comparison. No contact data, descriptions or seat counts are bundled.
- **Cross-check** — [VHS course 731337](https://www.vhsit.berlin.de/VHSKURSE/BusinessPages/CourseDetail.aspx?id=731337) listed 20 meetings from 25 January to 25 February 2027, each 08:30–12:35. All 20 triples matched the JSON and the bundled extract. The value 100 in `anzahl_termine` corresponds here to the displayed teaching units (UE). Counting those as meetings would be wrong. Both views come from VHS. Agreement cannot establish that sessions will take place.
- **Local input** — individual working hours come only from the user or the explicitly fictional example. Pasted course lines and their expected count are user-supplied and unverified. A wrong but internally consistent list or a forgotten shift can still produce a misleading result.
- **Duplication check** — [VHS search help](https://www.vhsit.berlin.de/vhskurse/vhs_texte/Info_Kursfinden.aspx), the community [Kurssuche](https://kurssuche.itsfritz.net/) with weekday availability windows, [Berlin VHS Explorer](https://github.com/chrisport/berlin-vhs-explorer) with date filters and [VHS Course Matcher](https://github.com/olivepol/VHS-Course-Matcher) with preference ranking were comparison points only. The inspected interfaces and descriptions did not show a first conflict for irregular dated shifts with an explicit incomplete-list result. [Kurssuche also uses Berlin open data](https://kurssuche.itsfritz.net/ueber/). It adds no independent confirmation of times. No third-party code or catalogue was imported.

## Boundaries and maintenance

- Only explicit meetings are compared. No weekly expansion, holidays, travel buffers, attendance rules, enrolment or seat checks. The first hit has the earliest overlap start, irrespective of entry order. Touching endpoints contribute zero minutes. An overnight shift is clipped to the meeting day in the chart.
- Use Berlin wall-clock dates in 2000–2099, minute precision, same-day courses and shifts shorter than 24 clock hours. Reversed times require **+1** on a shift. Missing or repeated Berlin clock-change endpoints are uncertain. The chart depicts clock readings, not elapsed minutes across a clock change.
- Missing counts, count mismatches, bad rows, duplicate meetings, empty or invalid shifts and entirely past courses give an unknown result. The bundled snapshot also becomes uncertain if the Berlin date is before the check date or more than 30 days later, starting **2027-01-12**. This is a conservative pilot choice. The app does not fetch updates.
- The project maintainer should recheck monthly and before refreshing the bundle. Verify licence and attribution in the registry, locate the course by ID in the current JSON, and compare each `beginn_datum`, `beginn_uhrzeit`, `ende_uhrzeit` with the detail page. The prefix may change. Never rely on record order or a truncated record. If the sources differ or rights are unclear, withhold an updated extract and use local entry. On agreement update `snapshot` in `check.js`, the course summary and links in `index.html`, the sample shifts in `app.js`, tests and this evidence together. Replace an expired listing only after the same checks.

## Verification

Run from the repository root with Node.js 24+ for the tests. No package install is required.

```sh
cd projects/vhs-shift-conflicts
node --test
TZ=America/Los_Angeles node --test
```

Open [index.html](index.html) offline. The first three expectations assume the 2026-12-12 check date.

1. **Beispiel** shows 26 January 2027, **08:30–10:30**. Expand the list for 20 meetings and two affected dates. The other overlap is 3 February, 11:00–12:35.
2. Switch to **Mein Plan**. The blank row is unknown. Enter 25 January 2027, 12:35–19:00 for no overlap. Move the start to 12:34 for a one-minute hit. Add a blank row to make the answer uncertain while retaining that hit. Remove that row.
3. Change the remaining row to 31 January 2027, 22:00–09:00. It stays unknown until **+1** is checked. Expect 1 February, 08:30–09:00.
4. Choose **Eigene Termine einfügen**. Paste `Mo, 01.02.2027, 08:30 - 12:35` with expected count 2. Expect uncertainty even with the known hit. Duplicating the line must keep it uncertain. With only `Di, 02.02.2027, 08:30 - 12:35` and count 2 there is no hit and the result must still be unknown.
5. On a stale snapshot the example still shows the recorded overlap with **Ergebnis unklar**. A non-overlapping shift cannot clear it. Recheck with current user-supplied dates.

On 2026-12-12 all 11 Node tests passed in both runs using Node 25.6.1. Isolated offline Chromium passed the input flows at 1344 × 920 and 390 × 844. Only the four local files loaded. A fixed browser clock at 2027-01-12 Berlin time also produced the stale warning with and without a hit.

Pasting all 20 meeting lines from the course page reproduced both example conflicts. Omitting 26 January while keeping the expected count at 20 left 3 February visible under **Ergebnis unklar**. Omitting both affected dates kept the result unknown. Physical phones, Safari, Firefox and live attendance were not tested.

For a later resident trial, compare 20 identical decisions against manual use of the VHS detail page and a calendar sheet, including input time. Stop on any missed overlap, any missing session presented as free, or less than 20% time saved. The pilot has no measured speed advantage yet.
