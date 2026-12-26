# OSZ Standortcheck Berlin

Welche Adresse gehört zu meinem Bildungsgang? Dieser lokale Pilot zeigt je zwei Standorte von vier Berliner Schulen. Für **zwei Bildungsgänge der Anna-Freud-Schule** liegt ein eigener Beleg der Schule vor. Bei allen anderen Kombinationen bleibt das Ziel offen. Vor der Fahrt bitte die Einladung, den Eingang und den Termin mit der Schule abgleichen.

## Öffnen und ausprobieren

Im Arbeitsverzeichnis des Repos auf macOS ausführen oder `index.html` direkt im Browser öffnen.

```sh
cd projects/osz-campus-check
open index.html
```

JavaScript muss aktiviert sein. Die Dateien bleiben zusammen im selben Ordner. Es gibt keinen Build, Server oder Installationsschritt. Nur das Öffnen externer Links braucht Internet. Die Auswahl wird lokal ausgewertet. Das Tool speichert keine Eingaben und nimmt keinen Kontakt auf.

1. Zum Start sind Anna-Freud-Schule und **BFS** ausgewählt. Vergleiche [Halemweg und Klixstraße](preview.png).
2. Wähle **FS – Sozialpädagogik**. Jetzt ist [die Filiale mit eigenem Eingang](branch.png) markiert. Wähle danach **FS – Fachschule (ohne Fachrichtung)**. Keine Adresse ist mehr markiert.
3. Wechsle zu **OSZ Bürowirtschaft 1**. Wähle erneut BFS. Nur ein Eintrag führt BFS. Trotzdem bleibt der Standort unbekannt. Über **Bei der Schule prüfen** kannst du bei der Schule nachsehen. Eine sinnvolle Frage ist „An welchem Standort und Eingang findet mein Termin für diesen Bildungsgang statt?“
4. Fehlt deine Schule, öffne die [vollständige Berliner OSZ-Karte](https://www.berlin.de/osz/osz-karte/). Die Auswahlliste der Bildungsgänge dient dem Vergleich und sagt nichts über das Angebot einer Schule aus.

**Fiktives Beispiel öffnen** im Seitenfuß lädt `index.html?demo` mit [frei erfundenen Daten](demo.js). LUX führt zur Filiale in Musterstadt, TON steht bei beiden Standorten, WEB nur beim ersten. Für TON und WEB fehlt der Nachweis. Die Demo zeigt keine Links zu echten Schulen. Alle folgenden Beobachtungen beziehen sich auf die Berliner Daten.

## Belege vom 12. Dezember 2026

Die [Startseite der Anna-Freud-Schule](https://www.anna-freud-osz.de/) enthält unten nach den Meldungen zwei Standortblöcke. Beide wurden am 12.12.2026 manuell gelesen. Die [Schulstruktur](https://www.anna-freud-osz.de/ueber-uns/schulstruktur) hilft beim Auflösen der Kürzel.

| Auswahl | Schulbeleg und genaue Fundstelle | Eintrag im OSZ-Verzeichnis | Geprüft |
|---|---|---|---|
| BFS · Berufsfachschule | [Erster Standortblock](https://www.anna-freud-osz.de/) mit BFS in der Überschrift und Halemweg 22, 13627 Berlin direkt darunter. Schulstruktur, Abteilung II. | 04B05 führt BFS. Bei 04B05 (1) fehlt BFS. | 12.12.2026 |
| FS · Fachschule für Sozialpädagogik, Erzieherausbildung | [Zweiter Standortblock](https://www.anna-freud-osz.de/) zur Erzieherausbildung mit Klixstraße 7, 10823 Berlin und Eingang über Grunewaldstraße 77. Schulstruktur, Abteilung III. | 04B05 (1) und 04B05 führen beide FS. Nur die konkrete Fachrichtung wird zugeordnet. | 12.12.2026 |

Die [Besuchshinweise für den 18.02.2027](https://www.anna-freud-osz.de/termin/tag-der-offenen-tuer-2027) stimmten am 12.12.2026 für beide Gruppen überein. Sie gelten für diesen Tag der offenen Tür. Daraus folgt keine Zusage für Einzeltermine. Die Schulstruktur nennt bei FS auch Heilpädagogik. Das allgemeine Kürzel bleibt deshalb offen.

### Umfang und Nutzungsbedingungen

- Die Senatsverwaltung für Bildung, Jugend und Familie führt [Passendes OSZ finden](https://www.berlin.de/osz/osz-karte/). Abruf von [Katalog](https://datenregister.berlin.de/api/3/action/package_show?id=simple_search_wwwberlindeoszoszkarte) und [JSON](https://www.berlin.de/osz/osz-karte/index.php/index/all.json?q=) am 12.12.2026. Datenstand laut Anbieter 28.11.2025, Katalogänderung 20.07.2026. Der Katalog nennt [cc-zero](https://opendefinition.org/licenses/cc-zero/) für den Datensatz. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) erlaubt die Wiederverwendung und Bearbeitung. [directory.js](directory.js) enthält nur die für den Vergleich benötigten Angaben, keine Telefon-, Fax- oder E-Mail-Felder.
- Gemessen wurden 49 Einträge und 45 Grundnummern nach Entfernen eines abschließenden nummerierten Klammerzusatzes. Die vier Paare umfassen [Anna-Freud](https://www.anna-freud-osz.de/) (04B05), [August-Sander](https://www.august-sander-schule.de/) (02B01), [Brillat-Savarin](https://www.osz-gastgewerbe.de/) (03B04) und [OSZ Bürowirtschaft 1](https://osz-buerowirtschaft.de/) (06B03). Die übrigen 41 Einzelzeilen sind ausgeklammert. Aus einer Einzelzeile lässt sich die Zahl der Standorte nicht bestimmen.
- „Hauptstandort“ bezeichnet hier den Eintrag ohne Zusatz, „Filiale“ bzw. „Zweiter Standort“ den zugehörigen zweiten Eintrag gemäß Verzeichnisnamen. Diese Bezeichnungen begründen keine Zuständigkeit. Die Nummern helfen nur beim Gegenüberstellen. `FS-SP` und `DQ` sind lokale Schlüssel für die konkrete Fachrichtung und den doppelt qualifizierenden Bildungsgang.
- Die vier Schulwebsites waren am 12.12.2026 per HTTPS erreichbar, teilweise nach Weiterleitung. Eine offene Lizenz für Schultexte wurde nicht festgestellt, siehe auch [Impressum der Anna-Freud-Schule](https://www.anna-freud-osz.de/impressum). Die manuellen Hinweise enthalten selbst formulierte Fakten und Links. Keine kopierten Seiten, Bilder oder Kontaktlisten. Die Illustration und die Beispieldaten wurden für diesen Pilot erstellt.

## Prüfung und Pflege

Ziel der Tests ist eine nachvollziehbare Adresse nur bei eindeutiger Übereinstimmung von Schule, konkretem Bildungsgang, Standort, Verzeichniseintrag und datiertem Beleg. Kein Treffer, doppelte Belege, ein falscher Code oder eine abweichende Adresse ergeben in [check.js](check.js) kein Ziel. Alleinige und mehrfache Verzeichnistreffer bleiben ohne Schulbeleg gleichwertig offen.

Am 12.12.2026 im Projektordner mit Node.js 25.6.1 ausgeführt.

```sh
node --test check.test.js
node check-directory.js
```

- **9 von 9 Tests bestanden**, darunter 4 × 12 Kombinationen der internen Schlüssel, zwei bestätigte Ergebnisse, vertauschte Reihenfolge, uneindeutige und fehlende Belege sowie die separate Demo. Die Tests laufen offline ohne Fremdpakete.
- **8 von 8 Einträgen abgeglichen**. Der zweite Befehl nutzt curl für genau zwei GET-Anfragen an Katalog und JSON mit je 15 Sekunden und 1.000.000 Bytes als Grenzen. Prüft Lizenzkennung, Ressource, Gruppen, Nummern, Namensanfang, Website-Ursprung, Anschrift und Codes. Rohdaten werden weder ausgegeben noch gespeichert. Es gibt keine automatische Änderung am lokalen Stand oder Prüfung der Schultexte.

Optionaler Browserlauf mit vorhandenem Playwright 1.66.0 und Chromium. Wenn Playwright bereits im Suchpfad ist, genügt `node smoke.js`. Der folgende genaue Aufruf nutzte den lokalen Paketcache. Der Pfad ist rechnerabhängig. Die Option `--screenshots` schreibt die zwei oben verlinkten PNG-Dateien neu.

```sh
NODE_PATH="$HOME/.npm/_npx/e41f203b7505f1fb/node_modules" node smoke.js --screenshots
```

**6 Berliner Fälle und 2 fiktive Fälle bestanden.** Chromium öffnete die lokale Datei offline. Geprüft wurden BS, BFS, FS und FS mit Fachrichtung an der Anna-Freud-Schule, BFS an zwei anderen Schulen, das Zurücksetzen beim Schulwechsel, die Demo und der Rückweg. Zusätzlich geprüft wurden die Druckansicht per CSS und schmale Ansichten. Keine HTTP(S)-Anfragen der Seite und keine JavaScript-Fehler im Lauf. Der Browser öffnete keine Schullinks. Kein Papierausdruck, kein Test an einem physischen Mobilgerät.

### Wann erneut prüfen

Zu jeder Anmeldephase und jedem Schulhalbjahr den Verzeichnisvergleich wiederholen. Die beiden Standortblöcke von Hand mit der Schulstruktur und den aktuellen Besuchshinweisen abgleichen. Nur nach Prüfung die jeweiligen Daten und Belege in `directory.js` aktualisieren und die Tests erneut ausführen. Bei Widerspruch oder nicht mehr prüfbarer Quelle die betroffene Zuordnung aus `evidence` nehmen, bis die Schule sie eindeutig belegt. Bei geänderten Nutzungsbedingungen die Übernahme aussetzen.

Der Offline-Stand erkennt spätere Änderungen oder ausgefallene Links nicht selbst. Ungeprüft bleiben die Zuordnungen der drei anderen Schulen, Räume, Anmeldeorte, Barrierefreiheit und tatsächlicher Zugang vor Ort. Eine Nutzerstudie steht aus. In fünf Besuchsaufgaben mit der normalen OSZ-Suche vergleichen und den Pilot überdenken, falls er keine Verwechslung verhindert. Zeitgewinn und vermiedene Fehlfahrten wurden nicht gemessen.
