# Baustellen-Tracker Berlin

Hat sich das geplante Ende einer Einschränkung auf meinem Weg verschoben? Öffne die [Beispielansicht](demo.html) lokal im Browser und suche nach einer Straße. Die Beispiele sind erfunden. Für deine Route kannst du die aktuelle Meldung bei der [Verkehrsinformationszentrale Berlin](https://viz.berlin.de/verkehr-in-berlin/baustellen-sperrungen-und-sonstige-storungen/) prüfen.

## Eigene Beobachtungen sammeln

Du brauchst macOS oder Linux, Python 3.11 mit der Zeitzonendatenbank für `Europe/Berlin` und für jeden neuen Abruf eine Internetverbindung. Alle Befehle laufen in `projects/baustellen-tracker/`. Die fertige HTML-Datei kannst du anschließend offline öffnen.

```sh
mkdir -p local
python3.11 tracker.py capture --store local/viz &&
  python3.11 tracker.py history --store local/viz > local/history.json &&
  python3.11 render.py local/history.json local/index.html
```

Öffne `local/index.html` per Doppelklick. Beim ersten Abruf siehst du die Ausgangslage. Führe für den nächsten Vergleich dieselben Befehle später manuell aus und lade die Seite neu. Bewahre `local/viz` für spätere Vergleiche auf. Bei einem Abruf- oder Validierungsfehler bleiben die bisherigen Beobachtungen und die Ansicht erhalten.

## Was ein Vergleich aussagt

Der Tracker vergleicht dieselbe VIZ-Meldungs-ID in aufeinanderfolgenden erfolgreichen Abrufen. Zu jedem Abruf speichert er Quelle, Beobachtungszeit, ID, Abschnitt, GeoJSON-Geometrie und das geplante Ende aus `properties.validity.to`. Beobachtungszeit und Plantermin sind getrennte Angaben. Für die Plantermine gilt Berliner Ortszeit.

- Ein späterer oder früherer Termin zeigt die beobachtete Verschiebung. Zwischen zwei Abrufen können weitere Änderungen liegen.
- Ein neu eingetragener Termin und ein entfallener Termin erscheinen als eigene Fälle. Zwei fehlende Termine ergeben einen unveränderten Stand.
- Fehlt eine bisherige ID beim nächsten Abruf, ist die Meldung aus diesem Datenstand verschwunden. Ob die Straße wieder frei ist, bleibt offen. Gleich benannte Abschnitte mit unterschiedlichen IDs können zu verschiedenen Meldungen gehören.
- Taucht eine ID nach einer Lücke wieder auf, beginnt ein neuer Vergleich. Die früheren Beobachtungen bleiben bei derselben ID nachlesbar.

## Offline prüfen

```sh
python3.11 -m unittest discover -s tests -v
python3.11 tracker.py capture --store local/demo --fixture tests/fixtures/before.geojson --observed-at 2026-04-01T10:00:00+02:00
python3.11 tracker.py capture --store local/demo --fixture tests/fixtures/after.geojson --observed-at 2026-04-02T10:00:00+02:00
python3.11 tracker.py history --store local/demo > local/demo-history.json
python3.11 render.py local/demo-history.json local/beispiel.html
cmp local/beispiel.html demo.html
```

In der Beispielstraße verschiebt sich der Endtermin vom 10. auf den 14. April, jeweils um 18 Uhr. Suche im lokal geöffneten Beispiel nach dieser Straße und klappe die frühere Beobachtung auf. Beide Abrufe sind erfunden. Wenn du die Befehle wiederholst, bleiben es zwei Beobachtungszeitpunkte. `cmp` endet bei identischen Seiten ohne Ausgabe.

Die sieben Offline-Tests prüfen die Vergleichsfälle, die Ausgabe der Karten und den Erhalt der Historie bei Fehlern. Sie decken unter anderem doppelte IDs, unterbrochene Schreibvorgänge und uneindeutige Ortszeiten bei der Zeitumstellung ab.

## Live-Prüfung am 1. Dezember 2026

Der Abruf um 22:21 Uhr Berliner Zeit enthielt 421 unterschiedliche Meldungs-IDs. Bei 40 fehlte der Endtermin. Für die Taubenstraße zwischen Mauerstraße und Glinkastraße meldete die Quelle den 18. Dezember 2026 um 23:59 Uhr. Die lokal erzeugte Ansicht zeigte diesen Wert nach Eingabe von „Taubenstraße“. Alle 421 Meldungen waren Erstbeobachtungen. Die Zahlen beziehen sich auf diesen Abruf.

## Quelle und Pflege

Digitale Plattform Stadtverkehr Berlin / Baustellen, Sperrungen und sonstige Störungen von besonderem verkehrlichem Interesse. Herausgeberin ist die Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt. Automate Berlin verwendet den GeoJSON-Abruf der **Landesmeldestelle**, übernimmt ausgewählte Felder, vereinheitlicht Zeiten und berechnet die Vergleiche. Quelle und Lizenz geprüft am 1. Dezember 2026. [Datensatz im Berliner Datenportal](https://daten.berlin.de/datensaetze/baustellen-sperrungen-und-sonstige-storungen-von-besonderem-verkehrlichem-interesse) · [GeoJSON](https://api.viz.berlin.de/tic3/baustellen_sperrungen_tic.json) · [Datenlizenz Deutschland – Namensnennung – Version 2.0](https://www.govdata.de/dl-de/by-2-0)

Der Datensatz enthält verkehrlich relevante Baustellen, Sperrungen und weitere Störungen. Die Übersicht übernimmt die Meldungen dieser Quelle. Kleinere Baustellen können fehlen. Bei Änderungen des Quellformats prüft die Projektpflege ID, Geometrie, Abschnitt und Datumsformat anhand eines frischen Abrufs und führt die Offline-Tests aus. Ein fehlgeschlagener Abruf zählt nicht als Beobachtung.
