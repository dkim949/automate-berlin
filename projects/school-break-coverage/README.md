# Ferienplan Berlin 2026/27

Welche Ferientage müssen wir noch aufteilen? Zwei Personen in einem Haushalt tragen ein, wann sie die Betreuung für den ganzen Tag übernehmen. Der Plan zeigt alle offenen Tage von Montag bis Freitag zum Aufteilen, Kopieren oder Drucken.

## Ausprobieren

[**index.html**](index.html) im Browser öffnen. Auf dem Mac geht das vom Projektordner aus mit `open index.html`. Die Dateien zusammen im Ordner lassen. Kein Server, Konto, Paket oder Kalenderzugriff nötig.

- **Offline-Beispiel** · Die Ferien und Zusagen in [demo.js](demo.js) sind frei erfunden. Von elf Wochentagen bleiben der 15., 21. und 30. April 2027 offen. Am 14. sind beide eingetragen. Beim Einzeltag am 21. auf **+ A** klicken. Danach bleiben zwei Tage. [Screenshot des Ausgangsplans](demo.png)
- **Eigener Plan** · Zuerst über **Berlin-CSV laden** die [Originaldatei](https://www.berlin.de/sen/bildung/service/daten/berliner-schulferien.csv) herunterladen. Anschließend über **CSV einlesen** die unveränderte Datei auswählen. Der erste erfolgreiche Import ersetzt das Beispiel samt Eingaben. Prüft die sieben Zeiträume unter **Ferienzeiten ansehen**. Das Einlesen einer bereits heruntergeladenen Datei funktioniert offline.
- **Zusagen** · Bei A und B einzelne Daten wie `12.04.2027, 16.04.2027` oder Zeiträume wie `12.04.2027 – 14.04.2027` eintragen. Das sind Formatbeispiele. Auch `2027-04-12..2027-04-14` funktioniert. Einträge mit Komma oder Zeilenumbruch trennen. Alternativ offene Tage per **+ A** oder **+ B** zuteilen. Zum Korrigieren den Eintrag im Textfeld ändern oder entfernen.
- **Absprechen** · Mit **Kopieren** oder **Drucken** die verbleibenden Tage mit Datum, Ferienbezeichnung und Hinweisen ausgeben. Falls der Browser die Zwischenablage sperrt, den markierten Text mit ⌘C oder Strg+C kopieren. Der Plan versendet nichts. Beim Neuladen gehen die Eingaben verloren.

## Was zählt?

Ein Tag ist offen, wenn er in mindestens einem importierten Zeitraum liegt, auf Montag bis Freitag fällt und für keine der beiden Personen eine Zusage vorliegt. Leere Listen bedeuten keine Zusage. Beide Grenzen zählen, auch wenn sie gleich sind. Der Plan zählt jedes Datum einmal. Überschneidungen der Personen stehen unter **Beide**. Doppelte Ferienzeiträume würden gemeinsam ausgewertet. Für die Originaldatei gilt zusätzlich der unten beschriebene Datenabgleich.

- Wochenenden und Zusagen außerhalb der Ferien zählen nicht. Der Plan weist ignorierte Zusagen pro Person aus. Gesetzliche Feiertage innerhalb der Zeiträume zählen bei Mo–Fr mit. Feiertage außerhalb der Datei werden nicht ergänzt. Auch vergangene Ferientage des Schuljahres sind enthalten.
- Ganze Kalendertage ohne Uhrzeiten. UTC dient nur zum Rechnen. Die Eingabegrenzen August 2026 bis einschließlich August 2027 schließen die Sommerferien ein. Das CSV-Feld `schuljahr` bestimmt die Auswahl.
- **Vor der Planung mit der Schule abgleichen.** [Abweichende Ferienordnungen und religiöse Ausnahmen](https://www.berlin.de/sen/bjf/service/kalender/ferien/termine/) sind ebenso wenig erfasst wie einzelne Schließtage, Hortangebote oder halbe Tage. Eine leere Liste offener Tage bestätigt nur die eingegebenen Zusagen. Keine Buchung, Platzgarantie oder Aussage über Urlaubsansprüche.
- Die Anwendung verarbeitet die Datei im Tab. Nur angeklickte externe Links brauchen Internet. Ausdruck und Zwischenablage können Rückschlüsse auf die Familie erlauben.

## Quelle und Ausfälle

Stand 12.12.2026 · Senatsverwaltung für Bildung, Jugend und Familie, [Schulferienkalender im Berliner Datenregister](https://datenregister.berlin.de/api/3/action/package_show?id=schulferienkalender-1736422). Der Katalog nennt [CC BY](https://opendefinition.org/licenses/cc-by/) ohne Versionsnummer. Vor einer Weiterverteilung die genaue Lizenz klären. Hier liegen weder Originaldateien noch eine kopierte Ferientabelle. Aus der lokal gewählten CSV werden die Zeiträume für 2026/27 ausgewählt, auf Wochentage verteilt und um die Zusagen bereinigt.

Das Einlesen prüft die Datumsgrenzen gegen den geprüften Stand. Bei geänderten oder fehlenden Zeiträumen, unbekanntem Format, mehr als 128 KiB oder fehlender Web-Crypto-Unterstützung bleibt der bisherige Plan mit Fehlermeldung sichtbar. Achtet auf die Überschrift **Beispiel** oder **Berlin-CSV**. Bei einer Abweichung die aktuellen Berliner Termine direkt prüfen. Ein früherer Download kann veraltet sein. Es gibt keine automatische Aktualisierung. Fehlerhafte Eingaben sperren die Auswertung bis zur Korrektur.

## Prüfung und Pflege

Im Projektordner mit einer aktuellen Node.js-Version ausführen. Die ersten beiden Befehle brauchen keine Zusatzpakete.

```sh
node --test coverage.test.js
node check-official.js
```

Der zweite Befehl lädt einmal CSV und ICS von Berlin.de in den Arbeitsspeicher. Optional mit bereits vorhandenem Playwright und Chromium `node smoke.js` für die Offline-Demo oder `node smoke.js --official` für den vollständigen CSV-Import ausführen. Ohne Playwright die Schritte oben im Browser prüfen.

Pro Halbjahr und nach Änderungen der Ferienordnung den Abgleich wiederholen. Vor einer Änderung des Prüfwerts auch einzelne freie Tage, die letzte Sommerferienwoche, die Regeln der Schulen und den aktuellen ICS-Link prüfen. Bei fehlenden Einzeltagen den Import gesperrt lassen. [Messwerte, fünf Kalenderbeispiele und Pflegehinweise](evidence.md)
